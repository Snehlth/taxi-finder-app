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

// Import API services
import {
    findLocation,
    getOneWayTrip,
    getRoundTrip,
    getDirection,
    findTaxis
} from './api.js';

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
    'STANDARD': {
        name: 'Standard',
        icon: 'car',
        image: 'https://images.unsplash.com/photo-1552519507-da3b142c6e3d?ixlib=rb-1.2.1&auto=format&fit=crop&w=500&q=60'
    },
    'EXECUTIVE': {
        name: 'Executive',
        icon: 'car-side',
        image: 'https://images.unsplash.com/photo-1503376785-2a5b2cafea9b?ixlib=rb-1.2.1&auto=format&fit=crop&w=500&q=60'
    },
    'LUXURY': {
        name: 'Luxury',
        icon: 'car-alt',
        image: 'https://images.unsplash.com/photo-1502877338535-766e1452684a?ixlib=rb-1.2.1&auto=format&fit=crop&w=500&q=60'
    },
    'VAN': {
        name: 'Van',
        icon: 'shuttle-van',
        image: 'https://images.unsplash.com/photo-1568605117036-5fe5e7bab0b7?ixlib=rb-1.2.1&auto=format&fit=crop&w=500&q=60'
    }
};

// DOM Elements
const searchForm = document.getElementById('searchForm');
const taxiGrid = document.getElementById('taxiGrid');
const pickupInput = document.getElementById('pickup');
const dropoffInput = document.getElementById('dropoff');
const dateInput = document.getElementById('date');
const timeInput = document.getElementById('time');

// Set minimum date to today
const today = new Date().toISOString().split('T')[0];
dateInput.min = today;
dateInput.value = today;

// Set default time to current time + 30 minutes
const now = new Date();
now.setMinutes(now.getMinutes() + 30);
timeInput.value = now.toTimeString().slice(0, 5);

// Initialize the app
function init() {
    // Set default date and time
    const now = new Date();
    const dateStr = now.toISOString().split('T')[0];
    const timeStr = now.toTimeString().slice(0, 5);
    
    dateInput.value = dateStr;
    timeInput.value = timeStr;
    
    // Set return date to tomorrow by default
    const tomorrow = new Date();
    tomorrow.setDate(tomorrow.getDate() + 1);
    document.getElementById('return-date').value = tomorrow.toISOString().split('T')[0];
    document.getElementById('return-time').value = timeStr;
    
    // Setup event listeners
    setupEventListeners();
    
    // Initialize with empty state
    displayTaxis([]);
}

// Display available taxis
function displayTaxis(taxis = []) {
    taxiGrid.innerHTML = '';
    
    if (!taxis.length) {
        taxiGrid.innerHTML = '<p class="no-taxis">No taxis available. Please adjust your search.</p>';
        return;
    }
    
    taxis.forEach(taxi => {
        const taxiType = TAXI_TYPES[taxi.vehicle_type] || TAXI_TYPES.STANDARD;
        const price = state.tripType === 'roundtrip' ? 
            (taxi.pricing?.total_price || 'N/A') : 
            (taxi.pricing?.price || 'N/A');
            
        const taxiCard = document.createElement('div');
        taxiCard.className = 'taxi-card';
        
        taxiCard.innerHTML = `
            <div class="taxi-image" style="background-image: url('${taxiType.image}');
                background-size: cover; background-position: center;"></div>
            <div class="taxi-details">
                <h3>${taxiType.name} ${taxi.vehicle_make || ''} ${taxi.vehicle_model || ''}</h3>
                <div class="taxi-meta">
                    <span><i class="fas fa-${taxiType.icon}"></i> ${taxiType.name}</span>
                    <span><i class="fas fa-users"></i> ${taxi.capacity || '4'} people</span>
                    <span><i class="far fa-clock"></i> ${taxi.eta || '5-15'} min</span>
                </div>
                <div class="taxi-features">
                    ${taxi.amenities ? taxi.amenities.map(amenity => 
                        `<span class="feature-tag">${amenity}</span>`
                    ).join('') : ''}
                </div>
                <div class="taxi-price">
                    ${price} ${taxi.pricing?.currency || 'INR'}
                    ${state.tripType === 'roundtrip' ? '<small>round trip</small>' : ''}
                </div>
                <button class="book-btn" data-taxi-id="${taxi.id}">
                    Book Now
                </button>
            </div>
        `;
        
        taxiGrid.appendChild(taxiCard);
    });
    
    // Add event listeners to book buttons
    document.querySelectorAll('.book-btn').forEach(button => {
        button.addEventListener('click', handleBookNow);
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
                findLocation(pickup),
                findLocation(dropoff)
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
            tripData = await getRoundTrip(
                pickupId,
                dropoffId,
                pickupTimeStr,
                returnTimeStr
            );
        } else {
            console.log('Getting one-way trip options...');
            tripData = await getOneWayTrip(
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
        
        // 5. Update state
        state = {
            ...state,
            selectedPickup: pickupLocation,
            selectedDropoff: dropoffLocation,
            tripType: isRoundTrip ? 'roundtrip' : 'oneway',
            pickupTime: pickupTimeStr,
            returnTime: returnTimeStr,
            availableTaxis: tripData.data?.vehicle_types || tripData || [],
            routeInfo: routeInfo
        };
        
        // 5. Update UI
        updateRouteInfo();
        displayTaxis(state.availableTaxis);
        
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
        distance: 5000, // 5km default (in meters)
        duration: 15,   // 15 minutes default
        coordinates: []
    };

    try {
        // If we don't have valid coordinates but have names, try to estimate
        if ((!start || !end || !start.lat || !start.lng || !end.lat || !end.lng) && startName && endName) {
            console.log('Estimating distance based on location names');
            // Simple estimation based on string similarity and common patterns
            const distance = estimateDistanceFromNames(startName, endName);
            const duration = Math.max(5, Math.round(distance / 0.5)); // Assume average 30km/h in city traffic
            
            return {
                distance: distance * 1000, // convert km to meters
                duration: duration,
                coordinates: []
            };
        }
        
        // If we don't have valid coordinates or names, return defaults
        if (!start || !end || !start.lat || !start.lng || !end.lat || !end.lng) {
            console.warn('Missing or invalid coordinates, using default values');
            return defaultValues;
        }

        // If start and end are the same, return a short trip
        if (start.lat === end.lat && start.lng === end.lng) {
            return {
                distance: 1000, // 1km
                duration: 5,    // 5 minutes
                coordinates: []
            };
        }

        console.log('Fetching route info from OpenRouteService...');
        const response = await fetch(
            `https://api.openrouteservice.org/v2/directions/driving-car?api_key=${CONFIG.ORS_API_KEY}&start=${start.lng},${start.lat}&end=${end.lng},${end.lat}`
        );
        
        if (!response.ok) {
            console.warn(`OpenRouteService API request failed with status ${response.status}`);
            // Fall back to estimation if we have names
            if (startName && endName) {
                const distance = estimateDistanceFromNames(startName, endName);
                const duration = Math.max(5, Math.round(distance / 0.5));
                return {
                    distance: distance * 1000,
                    duration: duration,
                    coordinates: []
                };
            }
            return defaultValues;
        }
        
        const data = await response.json();
        
        if (data.features && data.features.length > 0) {
            const route = data.features[0];
            return {
                distance: route.properties.segments[0].distance, // in meters
                duration: Math.ceil(route.properties.segments[0].duration / 60), // convert to minutes and round up
                coordinates: route.geometry.coordinates || []
            };
        }
        
        console.warn('No route found between locations');
        return {
            distance: 10000, // 10km default
            duration: 15 // 15 minutes default
        };
    } catch (error) {
        console.error('Error getting route info:', error);
        // Return default values if API call fails
        return {
            distance: 10000, // 10km default
            duration: 15 // 15 minutes default
        };
    }
}

// Calculate taxi options based on route information
function calculateTaxiOptions(routeInfo) {
    // Ensure we have valid route info, use defaults if not
    const distanceKm = routeInfo?.distance ? routeInfo.distance / 1000 : 10; // default to 10km
    const durationMin = Math.ceil(routeInfo?.duration || 15); // default to 15 minutes
    
    console.log('Calculating taxi options with:', { distanceKm, durationMin });
    
    return CONFIG.TAXI_TYPES.map(taxiType => ({
        ...taxiType,
        price: calculateFare(taxiType, distanceKm, durationMin),
        eta: calculateETA(), // Random ETA between 5-15 minutes
        distance: distanceKm,
        duration: durationMin
    }));
}

// Calculate fare based on distance and duration
function calculateFare(taxiType, distanceKm, durationMin) {
    const distanceCost = distanceKm * taxiType.pricePerKm;
    const timeCost = durationMin * taxiType.pricePerMin;
    return Math.round((taxiType.basePrice + distanceCost + timeCost) * 100) / 100;
}

// Calculate random ETA between 5-15 minutes
function calculateETA() {
    return Math.floor(Math.random() * 10) + 5;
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
        const taxiType = CONFIG.TAXI_TYPES[selectedTaxi.vehicle_type] || CONFIG.TAXI_TYPES.STANDARD;
        const price = state.tripType === 'roundtrip' ? 
            (selectedTaxi.pricing?.total_price || 'N/A') : 
            (selectedTaxi.pricing?.price || 'N/A');
        
        const message = `Booking Confirmed!\n\n` +
            `Taxi: ${taxiType.name} ${selectedTaxi.vehicle_make || ''} ${selectedTaxi.vehicle_model || ''}\n` +
            `Pickup: ${state.selectedPickup?.name || 'N/A'}\n` +
            `Dropoff: ${state.selectedDropoff?.name || 'N/A'}\n` +
            `Price: ${price} ${selectedTaxi.pricing?.currency || 'INR'}\n\n` +
            `Your driver will arrive in approximately ${selectedTaxi.eta || '5-15'} minutes.`;
        
        alert(message);
        // In a real app, you would handle the booking process here
    }
}

// Setup event listeners
function setupEventListeners() {
    searchForm.addEventListener('submit', handleSearch);
    setupTripTypeToggle();
    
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
                locations = await findLocation(query);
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

// Initialize the app when the DOM is loaded
document.addEventListener('DOMContentLoaded', init);
