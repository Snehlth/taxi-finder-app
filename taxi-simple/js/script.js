// Configuration
const CONFIG = {
    // Get your free API key from https://openrouteservice.org/
    ORS_API_KEY: '5b3ce3597851110001cf6248a6b9f5e8f1a44e2aa1a3a3a6f3c7a8e',
    
    // Taxi types and pricing
    TAXI_TYPES: [
        { id: 'standard', name: 'Standard', baseFare: 40, perKm: 12, perMin: 1, minFare: 80 },
        { id: 'premium', name: 'Premium', baseFare: 60, perKm: 18, perMin: 1.5, minFare: 120 },
        { id: 'xl', name: 'XL', baseFare: 80, perKm: 24, perMin: 2, minFare: 160 },
        { id: 'suv', name: 'SUV', baseFare: 100, perKm: 30, perMin: 2.5, minFare: 200 }
    ]
};

// Reference to the global TaxiAPI object
const TaxiAPI = window.TaxiAPI || {};

// Global state
let state = {
    selectedPickup: null,
    selectedDropoff: null,
    tripType: 'oneway',
    pickupTime: '',
    returnTime: '',
    availableTaxis: [],
    routeInfo: null,
    isLoading: false
};

// Taxi type mapping for icons and images
const TAXI_TYPES = {
    STANDARD: {
        name: 'Standard',
        icon: 'car',
        baseFare: 40,
        perKm: 14,
        perMin: 1.5,
        minFare: 80,
        image: 'https://img.icons8.com/color/480/000000/hatchback-car.png',
        description: 'Compact and economical ride for city commutes',
        capacity: 4,
        amenities: ['AC', 'Free WiFi', 'Phone Charger']
    },
    PREMIUM: {
        name: 'Premium Sedan',
        icon: 'car-side',
        baseFare: 60,
        perKm: 18,
        perMin: 2,
        minFare: 120,
        image: 'https://img.icons8.com/color/480/000000/sedan.png',
        description: 'Comfortable sedan with extra legroom',
        capacity: 4,
        amenities: ['AC', 'Free WiFi', 'Phone Charger', 'Water Bottle']
    },
    SUV: {
        name: 'SUV',
        icon: 'truck',
        baseFare: 80,
        perKm: 22,
        perMin: 2.5,
        minFare: 150,
        image: 'https://img.icons8.com/color/480/000000/suv.png',
        description: 'Spacious SUV perfect for groups and extra luggage',
        capacity: 6,
        amenities: ['AC', 'Free WiFi', 'Phone Charger', 'Water Bottle', 'Magazines']
    }
};

// DOM Elements
const searchForm = document.getElementById('searchForm');
const taxiGrid = document.getElementById('taxi-grid');
const pickupInput = document.getElementById('pickup');
const dropoffInput = document.getElementById('dropoff');
const dateInput = document.getElementById('date');
const timeInput = document.getElementById('time');
const returnDateInput = document.getElementById('return-date');
const returnTimeInput = document.getElementById('return-time');

// Set minimum date to today if date input exists
if (dateInput) {
    const today = new Date().toISOString().split('T')[0];
    dateInput.min = today;
    dateInput.value = today;
}

// Set default time to current time + 30 minutes if time input exists
if (timeInput) {
    const now = new Date();
    now.setMinutes(now.getMinutes() + 30);
    timeInput.value = now.toTimeString().slice(0, 5);
}

// Initialize the app
function init() {
    // Set return date to tomorrow by default if the element exists
    if (returnDateInput && returnTimeInput) {
        const today = new Date();
        const tomorrow = new Date(today);
        tomorrow.setDate(tomorrow.getDate() + 1);
        
        returnDateInput.min = today.toISOString().split('T')[0];
        returnDateInput.value = tomorrow.toISOString().split('T')[0];
        
        if (timeInput) {
            returnTimeInput.value = timeInput.value; // Use the same time as pickup time
        }
    }
    
    // Setup mobile menu
    const mobileMenuBtn = document.querySelector('.mobile-menu');
    const mainNav = document.querySelector('.main-nav');
    
    if (mobileMenuBtn && mainNav) {
        mobileMenuBtn.addEventListener('click', () => {
            mainNav.classList.toggle('active');
            mobileMenuBtn.classList.toggle('active');
        });
    }
    
    // Back to top button
    const backToTopBtn = document.getElementById('back-to-top');
    if (backToTopBtn) {
        window.addEventListener('scroll', () => {
            backToTopBtn.classList.toggle('show', window.pageYOffset > 300);
        });

        backToTopBtn.addEventListener('click', () => {
            window.scrollTo({
                top: 0,
                behavior: 'smooth'
            });
        });
    }
    
    // Smooth scrolling for anchor links
    document.querySelectorAll('a[href^="#"]').forEach(anchor => {
        anchor.addEventListener('click', function(e) {
            const href = this.getAttribute('href');
            if (href === '#') return;
            
            e.preventDefault();
            const target = document.querySelector(href);
            if (target) {
                target.scrollIntoView({
                    behavior: 'smooth',
                    block: 'start'
                });
                
                // Close mobile menu if open
                if (mainNav && mainNav.classList.contains('active')) {
                    mainNav.classList.remove('active');
                    mobileMenuBtn.classList.remove('active');
                }
            }
        });
    });
    
    // Setup event listeners
    setupEventListeners();
    
    // Initialize with empty state
    displayTaxis([]);
}

// Display available taxis
function displayTaxis(taxis = []) {
    if (!taxiGrid) {
        console.error('Taxi grid element not found');
        return;
    }
    
    taxiGrid.innerHTML = '';
    
    if (!taxis || !taxis.length) {
        taxiGrid.innerHTML = '<p class="no-taxis">No taxis available. Please adjust your search.</p>';
        return;
    }
    
    taxis.forEach(taxi => {
        try {
            // Get the taxi type information, default to STANDARD if not found
            let taxiTypeKey = (taxi.vehicle_type || 'STANDARD').toUpperCase();
            let taxiType = TAXI_TYPES[taxiTypeKey];
            
            // If the taxi type is not found, use STANDARD as fallback
            if (!taxiType) {
                console.warn(`Taxi type '${taxiTypeKey}' not found, using STANDARD`);
                taxiTypeKey = 'STANDARD';
                taxiType = TAXI_TYPES[taxiTypeKey] || {};
            }
            
            // Get the correct price based on trip type
            const price = state.tripType === 'roundtrip' ? 
                (taxi.pricing?.total_price ?? taxi.price) : 
                (taxi.pricing?.price ?? taxi.price);
            
            // Format the price with 2 decimal places
            const formattedPrice = typeof price === 'number' ? price.toFixed(2) : price;
            
            const taxiCard = document.createElement('div');
            taxiCard.className = 'taxi-card';
            
            // Create amenities HTML if they exist
            const amenities = Array.isArray(taxi.amenities) ? taxi.amenities : [];
            const amenitiesHtml = amenities.length > 0 ? 
                `<div class="taxi-features">
                    ${amenities.map(amenity => 
                        `<span class="feature-tag">${amenity}</span>`
                    ).join('')}
                </div>` : '';
            
            // Set the image URL - use the one from taxi data, then from type, then fallback
            const taxiImage = taxi.image || taxiType.image || 'https://img.icons8.com/color/480/000000/car.png';
            
            taxiCard.innerHTML = `
                <div class="taxi-image" style="background-image: url('${taxiImage}');">
                </div>
                <div class="taxi-card-content">
                    <h3>${taxiType.name || 'Taxi'} ${taxi.vehicle_make || ''} ${taxi.vehicle_model || ''}</h3>
                    <div class="taxi-meta">
                        <span><i class="fas fa-${taxiType.icon || 'car'}"></i> ${taxiType.name || 'Standard'}</span>
                        <span><i class="fas fa-users"></i> ${taxi.capacity || taxiType.capacity || '4'} people</span>
                        <span><i class="far fa-clock"></i> ${taxi.eta || taxiType.eta || '5-15 min'}</span>
                    </div>
                    ${amenitiesHtml}
                    <p>${taxi.description || taxiType.description || 'Comfortable and reliable ride'}</p>
                    <div class="taxi-price">
                        ₹${formattedPrice || 'N/A'} <span class="currency">${taxi.pricing?.currency || 'INR'}</span>
                        ${state.tripType === 'roundtrip' ? '<small>round trip</small>' : ''}
                    </div>
                    <button class="btn btn-primary book-btn" data-taxi-id="${taxi.id || 'standard'}">
                        <i class="fas fa-car"></i> Book Now
                    </button>
                </div>
            `;
            
            taxiGrid.appendChild(taxiCard);
        } catch (error) {
            console.error('Error rendering taxi card:', error, taxi);
        }
    });
    
    // Use event delegation for book buttons
    taxiGrid.addEventListener('click', (e) => {
        const bookBtn = e.target.closest('.book-btn');
        if (bookBtn) {
            handleBookNow({
                currentTarget: bookBtn,
                preventDefault: () => {}
            });
        }
    });
}

// Update route information
function updateRouteInfo() {
    const routeInfo = document.getElementById('route-info');
    if (!routeInfo || !state.routeInfo) return;
    
    const distance = (state.routeInfo.distance / 1000).toFixed(1); // Convert to km
    const duration = Math.ceil(state.routeInfo.duration / 60); // Convert to minutes
    
    routeInfo.innerHTML = `
        <div class="route-summary">
            <div class="route-point">
                <i class="fas fa-map-marker-alt"></i>
                <span>${state.selectedPickup?.name || 'Pickup'}</span>
            </div>
            <div class="route-details">
                <span>${distance} km • ${duration} min</span>
            </div>
            <div class="route-point">
                <i class="fas fa-flag-checkered"></i>
                <span>${state.selectedDropoff?.name || 'Dropoff'}</span>
            </div>
        </div>
    `;
}

// Set loading state
function setLoading(isLoading) {
    state.isLoading = isLoading;
    const submitBtn = document.querySelector('#searchForm button[type="submit"]');
    if (submitBtn) {
        submitBtn.disabled = isLoading;
        submitBtn.innerHTML = isLoading ? 
            '<i class="fas fa-spinner fa-spin"></i> Searching...' : 
            'Find Taxi';
    }
}

// Toggle return date/time fields based on trip type
function setupTripTypeToggle() {
    const tripTypeRadios = document.querySelectorAll('input[name="trip-type"]');
    const returnFields = document.getElementById('return-fields');
    
    tripTypeRadios.forEach(radio => {
        radio.addEventListener('change', (e) => {
            if (e.target.value === 'roundtrip') {
                returnFields.style.display = 'block';
            } else {
                returnFields.style.display = 'none';
            }
        });
    });
}

// Handle form submission
async function handleSearch(e) {
    e.preventDefault();
    
    const pickup = pickupInput.value.trim();
    const dropoff = dropoffInput.value.trim();
    const date = dateInput.value;
    const time = timeInput.value;
    const isRoundTrip = document.querySelector('input[name="trip-type"]:checked').value === 'roundtrip';
    
    if (!pickup || !dropoff) {
        showGlobalError('Please enter both pickup and dropoff locations');
        return;
    }
    
    try {
        setLoading(true);
        
        // Get stored location data from input fields
        let pickupData = pickupInput.dataset.fullData ? JSON.parse(pickupInput.dataset.fullData) : null;
        let dropoffData = dropoffInput.dataset.fullData ? JSON.parse(dropoffInput.dataset.fullData) : null;
        
        if (!pickupData || !dropoffData) {
            // Fallback to search if no stored data
            const [pickupLocations, dropoffLocations] = await Promise.all([
                TaxiAPI.findLocation(pickup),
                TaxiAPI.findLocation(dropoff)
            ]);
            
            if (!pickupLocations.length || !dropoffLocations.length) {
                throw new Error('Could not find one or both locations');
            }
            
            // Use first result
            pickupData = pickupLocations[0];
            dropoffData = dropoffLocations[0];
        }
        
        const pickupLocation = pickupData;
        const dropoffLocation = dropoffData;
        
        console.log('Using pickup location:', pickupLocation);
        console.log('Using dropoff location:', dropoffLocation);
        
        // Use name as fallback if place_id is not available
        const pickupId = pickupLocation.place_id || encodeURIComponent(pickupLocation.name);
        const dropoffId = dropoffLocation.place_id || encodeURIComponent(dropoffLocation.name);
        
        console.log('Using location IDs:', { pickupId, dropoffId });
        
        // Format time for API (HH:mm:ss)
        const pickupDateTime = new Date(`${date}T${time}`);
        const pickupTimeStr = pickupDateTime.toTimeString().split(' ')[0];
        
        let returnTimeStr = '';
        if (isRoundTrip) {
            const returnTimeInput = document.getElementById('return-time');
            const returnDateInput = document.getElementById('return-date');
            const returnDateTime = new Date(`${returnDateInput.value}T${returnTimeInput.value}`);
            returnTimeStr = returnDateTime.toTimeString().split(' ')[0];
        }
        
        // 2. Get taxi options based on trip type
        let tripData;
        if (isRoundTrip) {
            console.log('Getting round trip options...');
            tripData = await TaxiAPI.getRoundTrip(
                pickupId,
                dropoffId,
                pickupTimeStr,
                returnTimeStr
            );
        } else {
            console.log('Getting one-way trip options...');
            tripData = await TaxiAPI.getOneWayTrip(
                pickupId,
                dropoffId,
                pickupTimeStr
            );
        }
        
        console.log('Trip data:', tripData);
        
        // 3. Get route information for display
        let routeInfo;
        const pickupCoords = pickupLocation.geometry?.location || pickupLocation.location || { lat: 0, lng: 0 };
        const dropoffCoords = dropoffLocation.geometry?.location || dropoffLocation.location || { lat: 0, lng: 0 };
        
        // Get route info with location names for better estimation
        routeInfo = await getRouteInfo(
            pickupCoords,
            dropoffCoords,
            pickupLocation.name || pickup,
            dropoffLocation.name || dropoff
        );
        
        // If we have coordinates in the trip data, use those for more accurate info
        if (tripData.data?.pickup?.location && tripData.data?.dropoff?.location) {
            const tripRouteInfo = await getRouteInfo(
                tripData.data.pickup.location,
                tripData.data.dropoff.location,
                tripData.data.pickup.name || pickup,
                tripData.data.dropoff.name || dropoff
            );
            
            // Only update if we got valid info
            if (tripRouteInfo && tripRouteInfo.distance > 0) {
                routeInfo = tripRouteInfo;
            }
        }
        
        console.log('Route info:', routeInfo);
        
        // 4. If we have distance/duration from trip data, use that instead of route info
        if (tripData.data?.distance && tripData.data?.duration) {
            routeInfo = {
                ...routeInfo,
                distance: tripData.data.distance * 1000, // convert km to meters
                duration: tripData.data.duration
            };
        }
        
        // 5. Process taxi data
        let availableTaxis = [];
        if (tripData.data?.vehicle_types) {
            availableTaxis = tripData.data.vehicle_types.map(vehicle => ({
                ...vehicle,
                // Ensure all required fields have defaults
                id: vehicle.id || 'standard',
                vehicle_type: (vehicle.vehicle_type || 'standard').toUpperCase(),
                capacity: vehicle.capacity || 4,
                eta: vehicle.eta || '5-15',
                amenities: Array.isArray(vehicle.amenities) ? vehicle.amenities : [],
                pricing: {
                    price: vehicle.pricing?.price || 0,
                    total_price: vehicle.pricing?.total_price || 0,
                    currency: vehicle.pricing?.currency || 'INR'
                },
                // Add image if not present
                image: vehicle.image || ''
            }));
        } else if (Array.isArray(tripData)) {
            // Handle case where tripData is already an array of vehicles
            availableTaxis = tripData.map(vehicle => ({
                ...vehicle,
                id: vehicle.id || 'standard',
                vehicle_type: (vehicle.vehicle_type || 'standard').toUpperCase(),
                capacity: vehicle.capacity || 4,
                eta: vehicle.eta || '5-15',
                amenities: Array.isArray(vehicle.amenities) ? vehicle.amenities : [],
                pricing: {
                    price: vehicle.pricing?.price || 0,
                    total_price: vehicle.pricing?.total_price || 0,
                    currency: vehicle.pricing?.currency || 'INR'
                },
                image: vehicle.image || ''
            }));
        }
        
        // 6. Update state
        state = {
            ...state,
            selectedPickup: pickupLocation,
            selectedDropoff: dropoffLocation,
            tripType: isRoundTrip ? 'roundtrip' : 'oneway',
            pickupTime: pickupTimeStr,
            returnTime: returnTimeStr,
            availableTaxis: availableTaxis,
            routeInfo: routeInfo
        };
        
        // 7. Update UI
        updateRouteInfo();
        displayTaxis(availableTaxis);
        
    } catch (error) {
        console.error('Search error:', error);
        showGlobalError(error.message || 'An error occurred while searching for taxis');
    } finally {
        setLoading(false);
    }
}

// Geocode address to coordinates using OpenRouteService
async function geocodeAddress(address) {
    const response = await fetch(
        `https://api.openrouteservice.org/geocode/search?api_key=${CONFIG.ORS_API_KEY}&text=${encodeURIComponent(address)}`
    );
    
    const data = await response.json();
    
    if (data.features && data.features.length > 0) {
        const [lng, lat] = data.features[0].geometry.coordinates;
        return { lat, lng };
    }
    
    return null;
}

// Get route information (distance in meters, duration in seconds)
async function getRouteInfo(start, end, startName = '', endName = '') {
    // Default values if we can't get real route info
    const defaultValues = {
        distance: 10, // 10km default
        duration: 20, // 20 minutes default
        start: startName || 'Current Location',
        end: endName || 'Destination',
        isEstimated: true,
        coordinates: []
    };

    // Helper function to calculate distance using Haversine formula
    const calculateDistance = (lat1, lon1, lat2, lon2) => {
        const R = 6371; // Earth's radius in km
        const dLat = toRad(lat2 - lat1);
        const dLon = toRad(lon2 - lon1);
        const a = 
            Math.sin(dLat/2) * Math.sin(dLat/2) +
            Math.cos(toRad(lat1)) * Math.cos(toRad(lat2)) * 
            Math.sin(dLon/2) * Math.sin(dLon/2);
        const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1-a));
        return R * c; // Distance in km
    };

    setLoading(true);
    
    try {
        // If we don't have valid coordinates or names, return defaults
        if (!start || !end || !start.lat || !start.lng || !end.lat || !end.lng) {
            console.warn('Missing or invalid coordinates, using default values');
            return defaultValues;
        }
        
        // If start and end are the same, return a short trip
        if (start.lat === end.lat && start.lng === end.lng) {
            return {
                distance: 1, // 1km
                duration: 5, // 5 minutes
                start: startName || `${start.lat},${start.lng}`,
                end: endName || `${end.lat},${end.lng}`,
                isEstimated: true,
                coordinates: []
            };
        }

        // Try to get route from OpenRouteService API
        const proxyUrl = 'https://cors-anywhere.herokuapp.com/';
        const apiUrl = `https://api.openrouteservice.org/v2/directions/driving-car?api_key=${CONFIG.ORS_API_KEY}&start=${start.lng},${start.lat}&end=${end.lng},${end.lat}`;
        
        console.log('Fetching route info from OpenRouteService...');
        
        try {
            const response = await fetch(proxyUrl + apiUrl, {
                headers: {
                    'X-Requested-With': 'XMLHttpRequest'
                },
                // Add a timeout to prevent hanging
                signal: AbortSignal.timeout(5000)
            });
            
            if (!response.ok) {
                throw new Error(`HTTP error! status: ${response.status}`);
            }
            
            const data = await response.json();
            
            if (!data.features || !data.features[0]) {
                throw new Error('No route found in API response');
            }
            
            const route = data.features[0];
            const distance = route.properties.segments[0].distance / 1000; // Convert to km
            const duration = route.properties.segments[0].duration / 60; // Convert to minutes
            
            return {
                distance,
                duration,
                start: startName || `${start.lat},${start.lng}`,
                end: endName || `${end.lat},${end.lng}`,
                isEstimated: false,
                coordinates: route.geometry?.coordinates || []
            };
        } catch (apiError) {
            console.warn('Error fetching route from OpenRouteService, using fallback calculation:', apiError);
            // Continue to fallback methods
        }
        
        // Fallback 1: Try to estimate based on location names if we have them
        if (startName && endName) {
            const estimatedDistance = estimateDistanceFromNames(startName, endName);
            if (estimatedDistance) {
                return {
                    distance: estimatedDistance,
                    duration: Math.max(10, Math.min(estimatedDistance * 2, 120)), // 2 min per km, max 2 hours
                    start: startName,
                    end: endName,
                    isEstimated: true,
                    coordinates: []
                };
            }
        }
        
        // Fallback 2: Estimate distance based on coordinates (Haversine formula)
        if (start && start.lat && start.lng && end && end.lat && end.lng) {
            const distance = calculateDistance(start.lat, start.lng, end.lat, end.lng);
            const duration = Math.max(5, Math.min(distance * 2, 120)); // 2 min per km, max 2 hours
            
            return {
                distance,
                duration,
                start: startName || `${start.lat},${start.lng}`,
                end: endName || `${end.lat},${end.lng}`,
                isEstimated: true,
                coordinates: []
            };
        }
        
        // If we get here, all fallbacks failed
        console.warn('All route calculation methods failed, using default values');
        return defaultValues;
        
    } catch (error) {
        console.error('Unexpected error in getRouteInfo:', error);
        return defaultValues;
    } finally {
        setLoading(false);
    }
}

// Calculate taxi options based on route information
function calculateTaxiOptions(routeInfo) {
    // Ensure we have valid route info, use defaults if not
    const distanceKm = routeInfo?.distance || 10; // Already in km from getRouteInfo
    const durationMin = Math.ceil(routeInfo?.duration || 15); // default to 15 minutes
    
    console.log('Calculating taxi options with:', { distanceKm, durationMin });
    
    // Map over the values of TAXI_TYPES object
    return Object.values(TAXI_TYPES).map(taxiType => ({
        ...taxiType,
        price: calculateFare(taxiType, distanceKm, durationMin),
        eta: calculateETA(), // Random ETA between 5-15 minutes
        distance: distanceKm,
        duration: durationMin,
        pricing: {
            price: calculateFare(taxiType, distanceKm, durationMin),
            total_price: calculateFare(taxiType, distanceKm * 2, durationMin * 2), // For round trips
            currency: 'INR',
            distance: distanceKm,
            duration: durationMin
        },
        vehicle_type: Object.entries(TAXI_TYPES).find(([key, value]) => value === taxiType)?.[0] || 'STANDARD',
        vehicle_make: '',
        vehicle_model: '',
        id: taxiType.id || 'standard',
        capacity: taxiType.capacity || 4
    }));
}

// Calculate fare based on distance and duration
function calculateFare(taxiType, distanceKm, durationMin) {
    const distanceCost = distanceKm * taxiType.perKm;
    const timeCost = durationMin * taxiType.perMin;
    const total = taxiType.baseFare + distanceCost + timeCost;
    // Ensure the fare is at least the minimum fare
    return Math.max(taxiType.minFare, Math.round(total));
}

// Calculate random ETA between 5-15 minutes and return as a string with 'min' suffix
function calculateETA() {
    const minutes = Math.floor(Math.random() * 11) + 5; // 5-15 minutes
    return `${minutes} min`;
}

// Helper function to convert degrees to radians
function toRad(degrees) {
    return degrees * Math.PI / 180;
}

/**
 * Estimate distance between two locations based on their names
 * This is a simple heuristic that looks for common patterns in location names
 * to estimate if they're close to each other
 */
function estimateDistanceFromNames(name1, name2) {
    // If names are the same or very similar, they're likely the same location
    if (name1.toLowerCase() === name2.toLowerCase()) {
        return 0.1; // 100 meters
    }
    
    // Extract common patterns (hotel names, street names, etc.)
    const words1 = name1.toLowerCase().split(/\s+/);
    const words2 = name2.toLowerCase().split(/\s+/);
    
    // Check for common words (excluding common words like 'hotel', 'street', etc.)
    const commonWords = ['hotel', 'inn', 'plaza', 'street', 'ave', 'avenue', 'road', 'rd', 'st'];
    const uniqueWords1 = words1.filter(word => word.length > 2 && !commonWords.includes(word));
    const uniqueWords2 = words2.filter(word => word.length > 2 && !commonWords.includes(word));
    
    // Count matching words
    const matchingWords = uniqueWords1.filter(word => uniqueWords2.includes(word));
    
    // If multiple words match, locations are likely close
    if (matchingWords.length >= 2) {
        return 0.5; // 500 meters
    }
    
    // Check for neighborhood names or landmarks that might be close
    const neighborhoods = [
        { names: ['times square', 'midtown', 'broadway'], distance: 2 },
        { names: ['soho', 'noho', 'tribeca'], distance: 3 },
        { names: ['central park', 'upper east', 'upper west'], distance: 4 },
        { names: ['wall street', 'financial district'], distance: 3 },
        { names: ['chelsea', 'meatpacking', 'west village'], distance: 3 }
    ];
    
    for (const area of neighborhoods) {
        const inArea1 = area.names.some(term => name1.toLowerCase().includes(term));
        const inArea2 = area.names.some(term => name2.toLowerCase().includes(term));
        
        if (inArea1 && inArea2) {
            return area.distance / 2; // Half the neighborhood size as estimate
        }
    }
    
    // Default to a medium distance if no other patterns match
    return 5; // 5 km
}

// Show global error message in the taxi grid
function showGlobalError(message) {
    taxiGrid.innerHTML = `<div class="error">${message}</div>`;
}

// Handle book now button click
function handleBookNow(e) {
    const taxiId = e.target.dataset.taxiId;
    const selectedTaxi = state.availableTaxis.find(taxi => taxi.id === taxiId);
    
    if (selectedTaxi) {
        // Get the taxi type information
        const taxiTypeKey = (selectedTaxi.vehicle_type || 'STANDARD').toUpperCase();
        const taxiType = TAXI_TYPES[taxiTypeKey] || {};
        
        // Get the correct price based on trip type
        const price = state.tripType === 'roundtrip' ? 
            (selectedTaxi.pricing?.total_price ?? selectedTaxi.price) : 
            (selectedTaxi.pricing?.price ?? selectedTaxi.price);
            
        // Format the price with 2 decimal places
        const formattedPrice = typeof price === 'number' ? price.toFixed(2) : price;
        
        const message = `🚕 Booking Confirmed!\n\n` +
            `Taxi: ${taxiType.name || 'Standard'} ${selectedTaxi.vehicle_make || ''} ${selectedTaxi.vehicle_model || ''}\n` +
            `Type: ${taxiType.name || 'Standard'}\n` +
            `Capacity: ${selectedTaxi.capacity || taxiType.capacity || '4'} people\n` +
            `Pickup: ${state.selectedPickup?.name || state.selectedPickup || 'N/A'}\n` +
            `Dropoff: ${state.selectedDropoff?.name || state.selectedDropoff || 'N/A'}\n` +
            `Trip Type: ${state.tripType === 'roundtrip' ? 'Round Trip' : 'One Way'}\n` +
            `Price: ₹${formattedPrice} ${selectedTaxi.pricing?.currency || 'INR'}\n` +
            `ETA: ${selectedTaxi.eta || '5-15 min'}\n\n` +
            `Your driver will be with you shortly. Thank you for choosing our service!`;
            
        // Show booking confirmation
        alert(message);
        
        // You could also update the UI to show the booking confirmation
        const bookingConfirmation = document.createElement('div');
        bookingConfirmation.className = 'booking-confirmation';
        bookingConfirmation.innerHTML = `
            <div class="booking-content">
                <h3>🚕 Booking Confirmed!</h3>
                <p>Your ${taxiType.name || 'Standard'} taxi is on its way.</p>
                <p>ETA: ${selectedTaxi.eta || '5-15 min'}</p>
                <button class="btn btn-close" id="closeBookingConfirmation">Close</button>
            </div>
        `;
        
        // Add to the page
        document.body.appendChild(bookingConfirmation);
        
        // Add event listener to close button
        const closeBtn = bookingConfirmation.querySelector('#closeBookingConfirmation');
        if (closeBtn) {
            closeBtn.addEventListener('click', () => {
                bookingConfirmation.remove();
            });
        }
        
        // Close after 10 seconds
        setTimeout(() => {
            if (document.body.contains(bookingConfirmation)) {
                bookingConfirmation.remove();
            }
        }, 10000);
        
        // You could also send this booking to a server here
        // For example: saveBooking(selectedTaxi, state);
    } else {
        console.error('Selected taxi not found');
        alert('Sorry, there was an error processing your booking. Please try again.');
    }
}

// Setup event listeners
function setupEventListeners() {
    // Form submission
    if (searchForm) {
        searchForm.addEventListener('submit', handleSearch);
    }
    
    // Trip type toggle
    const tripTypeRadios = document.querySelectorAll('input[name="trip-type"]');
    const returnFields = document.getElementById('return-fields');
    
    if (tripTypeRadios.length && returnFields) {
        tripTypeRadios.forEach(radio => {
            radio.addEventListener('change', (e) => {
                returnFields.style.display = e.target.value === 'roundtrip' ? 'block' : 'none';
            });
        });
    }
    
    // Initialize autocomplete for location inputs
    initAutocomplete('pickup');
    initAutocomplete('dropoff');
}

// Initialize location autocomplete
function initAutocomplete(elementId) {
    console.log(`Initializing autocomplete for: ${elementId}`);
    const input = document.getElementById(elementId);
    const suggestionsContainer = document.getElementById(`${elementId}-suggestions`);
    
    if (!input) {
        console.error(`Input element with ID '${elementId}' not found`);
        return;
    }
    
    if (!suggestionsContainer) {
        console.error(`Suggestions container with ID '${elementId}-suggestions' not found`);
        return;
    }
    
    const clearButton = input.nextElementSibling; // The clear button is the next sibling of the input
    let timeoutId;
    let currentFocus = -1;
    let locations = [];
    
    // Toggle clear button visibility based on input value
    function toggleClearButton() {
        if (input.value.trim() !== '') {
            clearButton.style.display = 'flex';
        } else {
            clearButton.style.display = 'none';
        }
    }
    
    // Handle clear button click
    clearButton.addEventListener('click', (e) => {
        e.stopPropagation();
        input.value = '';
        input.focus();
        toggleClearButton();
        suggestionsContainer.innerHTML = '';
        suggestionsContainer.classList.remove('visible');
        delete input.dataset.placeId;
        delete input.dataset.location;
    });
    
    // Hide suggestions when clicking outside
    document.addEventListener('click', (e) => {
        if (!input.contains(e.target) && !suggestionsContainer.contains(e.target)) {
            suggestionsContainer.classList.remove('visible');
        }
    });
    
    // Handle input focus
    input.addEventListener('focus', () => {
        input.setAttribute('aria-expanded', 'true');
        if (input.value.length >= 2 && suggestionsContainer.children.length > 0) {
            suggestionsContainer.classList.add('visible');
        }
    });
    
    // Handle input blur
    input.addEventListener('blur', () => {
        // Small delay to allow click events on suggestions to fire first
        setTimeout(() => {
            const activeElement = document.activeElement;
            if (activeElement !== input && !suggestionsContainer.contains(activeElement)) {
                suggestionsContainer.classList.remove('visible');
                input.setAttribute('aria-expanded', 'false');
            }
        }, 200);
    });
    
    // Handle input events
    input.addEventListener('input', async (e) => {
        console.log('Input event triggered for:', elementId);
        const query = e.target.value.trim();
        console.log('Input value:', query);
        currentFocus = -1;
        
        // Toggle clear button and update ARIA attributes
        toggleClearButton();
        const shouldExpand = query.length >= 2;
        console.log('Should expand suggestions:', shouldExpand);
        input.setAttribute('aria-expanded', shouldExpand ? 'true' : 'false');
        
        // Clear any pending API calls
        clearTimeout(timeoutId);
        
        if (query.length < 2) {
            suggestionsContainer.innerHTML = '';
            suggestionsContainer.classList.remove('visible');
            return;
        }
        
        console.log('Fetching location suggestions...');
        
        // Show loading state
        showLoading(suggestionsContainer);
        
        // Debounce API calls
        timeoutId = setTimeout(async () => {
            try {
                locations = await TaxiAPI.findLocation(query);
                if (locations.length === 0) {
                    showNoResults(suggestionsContainer);
                } else {
                    showSuggestions(locations, suggestionsContainer, input);
                }
            } catch (error) {
                console.error('Error fetching locations:', error);
                showError(suggestionsContainer, 'Failed to load locations. Please try again.');
            }
        }, 300);
    });
    
    // Initialize clear button state
    toggleClearButton();
    
    input.addEventListener('keydown', (e) => {
        const items = suggestionsContainer.querySelectorAll('.suggestion-item');
        
        if (e.key === 'ArrowDown') {
            e.preventDefault();
            currentFocus = Math.min(currentFocus + 1, items.length - 1);
            setActive(items);
        } else if (e.key === 'ArrowUp') {
            e.preventDefault();
            currentFocus = Math.max(currentFocus - 1, -1);
            setActive(items);
        } else if (e.key === 'Enter') {
            e.preventDefault();
            if (currentFocus > -1 && items[currentFocus]) {
                items[currentFocus].click();
            }
        } else if (e.key === 'Escape') {
            suggestionsContainer.classList.remove('visible');
        }
    });
    
    function setActive(items) {
        items.forEach((item, index) => {
            item.classList.toggle('highlighted', index === currentFocus);
            if (index === currentFocus) {
                item.scrollIntoView({ block: 'nearest' });
            }
        });
    }
    
    function showSuggestions(locations, container, input) {
        if (!locations || locations.length === 0) {
            container.innerHTML = '<div class="suggestion-item">No locations found</div>';
            container.classList.add('visible');
            return;
        }
        
        container.innerHTML = locations.map((location, index) => {
            const isCurrent = location.place_id === input.dataset.placeId;
            return `
                <div class="suggestion-item ${isCurrent ? 'selected' : ''}" 
                     data-place-id="${location.place_id}"
                     data-location='${JSON.stringify(location).replace(/'/g, '&apos;')}'>
                    <i class="fas fa-map-marker-alt location-icon"></i>
                    <div>
                        <div class="location-name">${location.name || 'Unnamed Location'}</div>
                        <div class="location-address">${location.address || ''}</div>
                    </div>
                </div>
            `;
        }).join('');
        
        // Add click event listeners to suggestion items
        container.querySelectorAll('.suggestion-item:not(.no-results):not(.loading):not(.error)').forEach((item, index) => {
            item.addEventListener('click', () => {
                function handleSuggestionClick(suggestion) {
                    console.log('Selected location:', suggestion);
                    input.value = suggestion.name;
                    input.dataset.placeId = suggestion.place_id;
                    input.dataset.location = JSON.stringify(suggestion.location);
                    input.dataset.fullData = JSON.stringify(suggestion); // Store full location data
                    suggestionsContainer.innerHTML = '';
                    suggestionsContainer.classList.remove('visible');
                    input.focus();
                }
                const suggestion = JSON.parse(item.dataset.location);
                handleSuggestionClick(suggestion);
                input.setAttribute('aria-expanded', 'false');
                
                // Focus the next input if this is the pickup location
                if (elementId === 'pickup') {
                    document.getElementById('dropoff').focus();
                } else {
                    input.focus(); // Keep focus on the current input if not switching
                }
            });
        });
        
        container.classList.add('visible');
    }
}

// Show loading state in suggestions
function showLoading(container) {
    container.innerHTML = `
        <div class="suggestion-item loading">
            <div class="spinner"></div>
            <span>Searching for locations...</span>
        </div>
    `;
    container.classList.add('visible');
}

// Show no results message
function showNoResults(container) {
    container.innerHTML = `
        <div class="suggestion-item no-results">
            No locations found. Try a different search term.
        </div>
    `;
    container.classList.add('visible');
}

// Show error message
function showError(container, message) {
    container.innerHTML = `
        <div class="suggestion-item error">
            <i class="fas fa-exclamation-circle"></i>
            ${message}
        </div>
    `;
    container.classList.add('visible');
}

console.log('Script loaded');

// Initialize static text
function initTypewriter() {
    const textElement = document.getElementById('typewriter-text');
    const cursorElement = document.querySelector('.typewriter-cursor');
    
    if (textElement) {
        textElement.textContent = 'Book Your Ride in 30 Seconds';
    }
    
    // Remove cursor if it exists
    if (cursorElement && cursorElement.parentNode) {
        cursorElement.parentNode.removeChild(cursorElement);
    }
}

// Initialize the app when the DOM is loaded
document.addEventListener('DOMContentLoaded', () => {
    // Check if TaxiAPI is available
    if (!window.TaxiAPI) {
        console.error('TaxiAPI not found. Make sure api.js is loaded before script.js');
        return;
    }
    
    console.log('Initializing app with TaxiAPI:', window.TaxiAPI);
    init();
    initTypewriter();
});
