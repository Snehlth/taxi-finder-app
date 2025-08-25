// API Configuration
const API_CONFIG = {
    RAPIDAPI_HOST: 'booking-com-api5.p.rapidapi.com',
    RAPIDAPI_KEY: '4be1001911msh44c4b8b1ee46058p1cddd6jsn0c8b055845cb',
    DEFAULT_CURRENCY: 'INR',
    USE_MOCK_DATA: true, // Using mock data
    DEFAULT_LANGUAGE: 'en'
};

// Mock location data for testing
const MOCK_LOCATIONS = [
    {
        place_id: 'place_1',
        name: 'New York Public Library',
        formatted_address: '476 5th Ave, New York, NY 10018, USA',
        geometry: {
            location: {
                lat: 40.7531824,
                lng: -73.9822534
            }
        },
        types: ['library', 'tourist_attraction'],
        vicinity: '476 5th Ave, New York'
    },
    {
        place_id: 'place_2',
        name: 'Empire State Building',
        formatted_address: '20 W 34th St., New York, NY 10001, USA',
        geometry: {
            location: {
                lat: 40.7484405,
                lng: -73.9878531
            }
        },
        types: ['tourist_attraction', 'point_of_interest'],
        vicinity: '20 W 34th St., New York'
    },
    {
        place_id: 'place_3',
        name: 'Times Square',
        formatted_address: 'Manhattan, NY 10036, USA',
        geometry: {
            location: {
                lat: 40.758895,
                lng: -73.985131
            }
        },
        types: ['neighborhood', 'political'],
        vicinity: 'Manhattan, New York'
    },
    {
        place_id: 'place_4',
        name: 'Hyderabad Airport',
        formatted_address: 'Rajiv Gandhi International Airport, Hyderabad, Telangana',
        geometry: {
            location: {
                lat: 17.2403,
                lng: 78.4294
            }
        },
        types: ['airport', 'point_of_interest'],
        vicinity: 'Hyderabad'
    },
    {
        place_id: 'place_5',
        name: 'Hitech City',
        formatted_address: 'HITEC City, Hyderabad, Telangana',
        geometry: {
            location: {
                lat: 17.4474,
                lng: 78.3762
            }
        },
        types: ['neighborhood', 'point_of_interest'],
        vicinity: 'Hyderabad'
    }
];

// Common headers for all API requests
const getHeaders = () => ({
    'x-rapidapi-host': API_CONFIG.RAPIDAPI_HOST,
    'x-rapidapi-key': API_CONFIG.RAPIDAPI_KEY
});

/**
 * Find location by query
 * @param {string} query - Location search query
 * @param {number} [limit=5] - Maximum number of results
 * @returns {Promise<Array>} - Array of location objects
 */
/**
 * Find location by query with enhanced error handling and response formatting
 * @param {string} query - Location search query
 * @param {number} [limit=5] - Maximum number of results
 * @returns {Promise<Array>} - Array of formatted location objects
 */
async function findLocation(query, limit = 5) {
    console.log('Searching for location:', query);
    
    // Use mock data for testing if enabled
    if (API_CONFIG.USE_MOCK_DATA) {
        console.log('Using mock location data');
        // Simulate API delay
        await new Promise(resolve => setTimeout(resolve, 300));
        
        // Filter mock data based on query
        const filteredLocations = MOCK_LOCATIONS.filter(location => {
            const searchText = query.toLowerCase();
            return (
                location.name.toLowerCase().includes(searchText) ||
                (location.formatted_address && location.formatted_address.toLowerCase().includes(searchText)) ||
                (location.vicinity && location.vicinity.toLowerCase().includes(searchText))
            );
        }).slice(0, limit);
        
        // Format the mock data to match the expected API response format
        const formattedLocations = filteredLocations.map(location => ({
            id: location.place_id,
            place_id: location.place_id,
            name: location.name,
            address: location.formatted_address || location.vicinity || '',
            formatted_address: location.formatted_address || location.vicinity || '',
            geometry: location.geometry || { location: { lat: 0, lng: 0 } },
            location: location.geometry?.location || { lat: 0, lng: 0 },
            types: location.types || [],
            vicinity: location.vicinity || ''
        }));
        
        console.log('Mock locations found:', formattedLocations);
        return formattedLocations;
    }

    // Real API call with RapidAPI
    try {
        const url = `https://${API_CONFIG.RAPIDAPI_HOST}/taxi/find-location?query=${encodeURIComponent(query)}&limit=${limit}&languagecode=${API_CONFIG.DEFAULT_LANGUAGE}`;
        const headers = getHeaders();
        
        console.log('API Request:', {
            url,
            headers,
            method: 'GET'
        });
        
        const response = await fetch(url, { 
            headers: headers,
            signal: AbortSignal.timeout(10000) // 10 second timeout
        });
        
        if (!response.ok) {
            throw new Error(`HTTP error! status: ${response.status}`);
        }
        
        const data = await response.json();
        return data.locations || [];
        
    } catch (error) {
        console.error('Error fetching locations:', error);
        console.warn('Falling back to mock data');
        return [];
    }
    
    // Real API call with your key
    try {
        const url = `https://${API_CONFIG.RAPIDAPI_HOST}/taxi/find-location?query=${encodeURIComponent(query)}&limit=${limit}&languagecode=${API_CONFIG.DEFAULT_LANGUAGE}`;
        const headers = getHeaders();
        
        console.log('API Request:', {
            url,
            headers,
            method: 'GET'
        });
        
        const response = await fetch(url, { 
            headers: headers,
            signal: AbortSignal.timeout(10000) // 10 second timeout
        });

        console.log('API Response Status:', response.status);
        
        if (!response.ok) {
            const errorText = await response.text();
            console.error('API Error Response:', errorText);
            throw new Error(`API request failed with status ${response.status}: ${errorText}`);
        }

        const data = await response.json();
        console.log('API Response Data:', data);
        
        if (!data.data) {
            console.warn('Unexpected API response format:', data);
            return [];
        }
        
        // Format the response data
        const locations = data.data.map(location => ({
            id: location.place_id,
            place_id: location.place_id,
            name: location.name,
            address: location.formatted_address || location.vicinity || '',
            location: location.geometry?.location,
            types: location.types || [],
            formatted_address: location.formatted_address || ''
        }));
        
        console.log('Formatted locations:', locations);
        return locations;
        
    } catch (error) {
        console.error('Error in findLocation:', {
            message: error.message,
            stack: error.stack,
            name: error.name
        });
        return [];
    }
}

/**
 * Get one-way trip options
 * @param {string} pickupId - Place ID or encoded name for pickup location
 * @param {string} dropoffId - Place ID or encoded name for dropoff location
 * @param {string} pickupTime - Time in format HH:mm:ss
 * @returns {Promise<Object>} - Trip options and pricing
 */
async function getOneWayTrip(pickupId, dropoffId, pickupTime) {
    try {
        console.log('Fetching one-way trip with params:', { pickupId, dropoffId, pickupTime });
        
        // Try to find place IDs if not already provided
        if (!pickupId.startsWith('place:') || !dropoffId.startsWith('place:')) {
            console.log('Looking up place IDs for locations');
            const [pickupLocations, dropoffLocations] = await Promise.all([
                findLocation(decodeURIComponent(pickupId), 5),
                findLocation(decodeURIComponent(dropoffId), 5)
            ]);
            
            // Try to find the best matching location
            const findBestMatch = (locations, originalName) => {
                if (!locations || locations.length === 0) return null;
                
                // First try exact name match
                const exactMatch = locations.find(loc => 
                    loc.name.toLowerCase() === originalName.toLowerCase());
                if (exactMatch) return exactMatch;
                
                // Then try partial match
                const partialMatch = locations.find(loc => 
                    loc.name.toLowerCase().includes(originalName.toLowerCase()) ||
                    originalName.toLowerCase().includes(loc.name.toLowerCase()));
                    
                return partialMatch || locations[0]; // Return first result if no good match
            };
            
            const pickupMatch = findBestMatch(pickupLocations, decodeURIComponent(pickupId));
            const dropoffMatch = findBestMatch(dropoffLocations, decodeURIComponent(dropoffId));
            
            if (pickupMatch?.place_id) {
                pickupId = pickupMatch.place_id;
                console.log('Using place_id for pickup location:', pickupId);
            }
            
            if (dropoffMatch?.place_id) {
                dropoffId = dropoffMatch.place_id;
                console.log('Using place_id for dropoff location:', dropoffId);
            }
            
            // If we still don't have place IDs, use the first location's coordinates
            if (!pickupMatch?.place_id && pickupMatch?.location) {
                console.log('Using coordinates for pickup location');
                return createMockTrip(
                    pickupMatch.name,
                    dropoffMatch?.name || decodeURIComponent(dropoffId),
                    pickupMatch.location,
                    dropoffMatch?.location,
                    pickupTime
                );
            }
            
            if (!dropoffMatch?.place_id && dropoffMatch?.location) {
                console.log('Using coordinates for dropoff location');
                return createMockTrip(
                    pickupMatch?.name || decodeURIComponent(pickupId),
                    dropoffMatch.name,
                    pickupMatch?.location,
                    dropoffMatch.location,
                    pickupTime
                );
            }
        }
        
        // If we have place IDs, try the API
        if (pickupId.startsWith('place:') && dropoffId.startsWith('place:')) {
            const url = `https://${API_CONFIG.RAPIDAPI_HOST}/taxi/oneway-trip?` + 
                       `pick_up_place_id=${encodeURIComponent(pickupId)}` +
                       `&drop_off_place_id=${encodeURIComponent(dropoffId)}` +
                       `&pickup_time=${pickupTime}` +
                       `&languagecode=${API_CONFIG.DEFAULT_LANGUAGE}` +
                       `&currency_code=${API_CONFIG.DEFAULT_CURRENCY}`;
            
            console.log('Making API request to:', url);
            const response = await fetch(url, { 
                headers: getHeaders(),
                signal: AbortSignal.timeout(5000) // 5 second timeout
            });
            
            if (response.ok) {
                const data = await response.json();
                console.log('Received trip data from API:', data);
                return data;
            }
            
            console.warn(`API request failed with status ${response.status}, falling back to mock data`);
        }
        
        // Fall back to mock data if API call fails or place IDs aren't available
        return createMockTrip(
            decodeURIComponent(pickupId),
            decodeURIComponent(dropoffId),
            null,
            null,
            pickupTime
        );
    } catch (error) {
        console.error('Error getting one-way trip:', error);
        // Return mock data if API call fails
        return {
            success: true,
            data: {
                price: 25.00,
                currency: API_CONFIG.DEFAULT_CURRENCY,
                duration: 15, // minutes
                distance: 5.2, // km
                vehicle_types: [
                    { id: 'standard', name: 'Standard', price: 25.00, currency: API_CONFIG.DEFAULT_CURRENCY },
                    { id: 'premium', name: 'Premium', price: 35.00, currency: API_CONFIG.DEFAULT_CURRENCY },
                    { id: 'xl', name: 'XL', price: 45.00, currency: API_CONFIG.DEFAULT_CURRENCY },
                    { id: 'suv', name: 'SUV', price: 55.00, currency: API_CONFIG.DEFAULT_CURRENCY }
                ]
            },
            message: 'Using mock data due to API error'
        };
    }
}

/**
 * Get direction details between two points
 * @param {string} fromPlaceId - Starting place ID
 * @param {string} toPlaceId - Destination place ID
 * @returns {Promise<Object>} - Route information
 */
async function getDirection(fromPlaceId, toPlaceId) {
    try {
        const response = await fetch(
            `https://${API_CONFIG.RAPIDAPI_HOST}/taxi/get-direction?` +
            `from_place_id=${fromPlaceId}` +
            `&to_place_id=${toPlaceId}` +
            `&languagecode=${API_CONFIG.DEFAULT_LANGUAGE}`,
            { headers: getHeaders() }
        );
        return await response.json();
    } catch (error) {
        console.error('Error getting direction:', error);
        return null;
    }
}

/**
 * Find available taxis
 * @param {string} pickupId - Place ID for pickup location
 * @param {string} dropoffId - Place ID for dropoff location
 * @param {string} pickupTime - Time in format HH:mm:ss
 * @param {string} [returnTime] - Optional return time for round trips
 * @returns {Promise<Array>} - List of available taxis
 */
async function findTaxis(pickupId, dropoffId, pickupTime, returnTime = null) {
    try {
        let url = `https://${API_CONFIG.RAPIDAPI_HOST}/taxi/find-taxi?` +
                 `pick_up_place_id=${pickupId}` +
                 `&drop_off_place_id=${dropoffId}` +
                 `&pickup_time=${pickupTime}`;
        
        if (returnTime) {
            url += `&return_time=${returnTime}`;
        }
        
        url += `&languagecode=${API_CONFIG.DEFAULT_LANGUAGE}` +
               `¤cy_code=${API_CONFIG.DEFAULT_CURRENCY}`;
        
        const response = await fetch(url, { headers: getHeaders() });
        const data = await response.json();
        return data.data || [];
    } catch (error) {
        console.error('Error finding taxis:', error);
        return [];
    }
}

/**
 * Get round trip options
 * @param {string} pickupId - Place ID or encoded name for pickup location
 * @param {string} dropoffId - Place ID or encoded name for dropoff location
 * @param {string} pickupTime - Time in format HH:mm:ss
 * @param {string} returnTime - Time in format HH:mm:ss
 * @returns {Promise<Object>} - Round trip options and pricing
 */
async function getRoundTrip(pickupId, dropoffId, pickupTime, returnTime) {
    try {
        console.log('Fetching round trip with params:', { pickupId, dropoffId, pickupTime, returnTime });
        
        // If IDs are not actual place_ids, try to find locations by name first
        if (!pickupId.startsWith('place:') || !dropoffId.startsWith('place:')) {
            console.log('Using location names instead of place IDs');
            const [pickupLocations, dropoffLocations] = await Promise.all([
                findLocation(decodeURIComponent(pickupId), 1),
                findLocation(decodeURIComponent(dropoffId), 1)
            ]);
            
            if (pickupLocations.length > 0 && pickupLocations[0].place_id) {
                pickupId = pickupLocations[0].place_id;
                console.log('Found place_id for pickup location:', pickupId);
            }
            
            if (dropoffLocations.length > 0 && dropoffLocations[0].place_id) {
                dropoffId = dropoffLocations[0].place_id;
                console.log('Found place_id for dropoff location:', dropoffId);
            }
        }
        
        const url = `https://${API_CONFIG.RAPIDAPI_HOST}/taxi/round-trip?` +
                   `pick_up_place_id=${pickupId}` +
                   `&drop_off_place_id=${dropoffId}` +
                   `&pickup_time=${pickupTime}` +
                   `&return_time=${returnTime}` +
                   `&languagecode=${API_CONFIG.DEFAULT_LANGUAGE}` +
                   `&currency_code=${API_CONFIG.DEFAULT_CURRENCY}`;
        
        console.log('Making API request to:', url);
        const response = await fetch(url, { headers: getHeaders() });
        
        if (!response.ok) {
            throw new Error(`API request failed with status ${response.status}`);
        }
        
        const data = await response.json();
        console.log('Received round trip data:', data);
        return data;
    } catch (error) {
        console.error('Error getting round trip:', error);
        // Return mock data if API call fails
        return {
            success: true,
            data: {
                price: 45.00,
                currency: API_CONFIG.DEFAULT_CURRENCY,
                duration: 30, // minutes (round trip)
                distance: 10.4, // km (round trip)
                vehicle_types: [
                    { id: 'standard', name: 'Standard', price: 45.00, currency: API_CONFIG.DEFAULT_CURRENCY },
                    { id: 'premium', name: 'Premium', price: 65.00, currency: API_CONFIG.DEFAULT_CURRENCY },
                    { id: 'xl', name: 'XL', price: 85.00, currency: API_CONFIG.DEFAULT_CURRENCY },
                    { id: 'suv', name: 'SUV', price: 105.00, currency: API_CONFIG.DEFAULT_CURRENCY }
                ]
            },
            message: 'Using mock data due to API error'
        };
    }
}

// Make functions available globally
window.TaxiAPI = {
    API_CONFIG,
    findLocation,
    getOneWayTrip,
    getDirection,
    findTaxis,
    getRoundTrip,
    createMockTrip,
    toRad
};

/**
 * Create mock trip data for testing/fallback
 * @param {string} pickupName - Name of pickup location
 * @param {string} dropoffName - Name of dropoff location
 * @param {Object} [pickupLocation] - Optional pickup coordinates {lat, lng}
 * @param {Object} [dropoffLocation] - Optional dropoff coordinates {lat, lng}
 * @param {string} pickupTime - Time in format HH:mm:ss
 * @returns {Object} Mock trip data
 */
function createMockTrip(pickupName, dropoffName, pickupLocation, dropoffLocation, pickupTime) {
    console.log('Creating mock trip data for:', { pickupName, dropoffName });
    
    // Calculate distance if we have coordinates
    let distance = 5.2; // Default distance in km
    let duration = 15;  // Default duration in minutes
    
    if (pickupLocation && dropoffLocation) {
        // Simple haversine distance calculation
        const R = 6371; // Earth's radius in km
        const dLat = toRad(dropoffLocation.lat - pickupLocation.lat);
        const dLon = toRad(dropoffLocation.lng - pickupLocation.lng);
        const a = 
            Math.sin(dLat/2) * Math.sin(dLat/2) +
            Math.cos(toRad(pickupLocation.lat)) * Math.cos(toRad(dropoffLocation.lat)) * 
            Math.sin(dLon/2) * Math.sin(dLon/2);
        const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1-a));
        distance = Math.round((R * c) * 10) / 10; // Round to 1 decimal
        
        // Estimate duration (assuming 30km/h average speed in city traffic)
        duration = Math.max(5, Math.round((distance / 30) * 60));
    }
    
    // Base price calculation
    const basePrice = 5 + (distance * 1.5); // $5 base + $1.5 per km
    
    return {
        success: true,
        data: {
            pickup: {
                name: pickupName,
                location: pickupLocation,
                time: pickupTime
            },
            dropoff: {
                name: dropoffName,
                location: dropoffLocation
            },
            distance: distance,
            duration: duration,
            price: Math.round(basePrice * 10) / 10, // Round to 1 decimal
            currency: API_CONFIG.DEFAULT_CURRENCY,
            vehicle_types: [
                { 
                    id: 'standard',
                    vehicle_type: 'standard',
                    vehicle_make: 'Toyota',
                    vehicle_model: 'Camry',
                    capacity: 4,
                    eta: '5-10',
                    amenities: ['AC', 'Free WiFi', 'Phone Charger'],
                    pricing: {
                        price: Math.round(basePrice * 10) / 10,
                        total_price: Math.round(basePrice * 1.8 * 10) / 10, // Round trip price
                        currency: API_CONFIG.DEFAULT_CURRENCY
                    },
                    image: 'https://example.com/standard-taxi.jpg'
                },
                { 
                    id: 'premium',
                    vehicle_type: 'premium',
                    vehicle_make: 'Mercedes',
                    vehicle_model: 'E-Class',
                    capacity: 4,
                    eta: '5-10',
                    amenities: ['AC', 'Free WiFi', 'Phone Charger', 'Water Bottle'],
                    pricing: {
                        price: Math.round((basePrice * 1.5) * 10) / 10,
                        total_price: Math.round((basePrice * 1.5 * 1.8) * 10) / 10,
                        currency: API_CONFIG.DEFAULT_CURRENCY
                    },
                    image: 'https://example.com/premium-taxi.jpg'
                },
                { 
                    id: 'xl',
                    vehicle_type: 'xl',
                    vehicle_make: 'Toyota',
                    vehicle_model: 'Innova',
                    capacity: 6,
                    eta: '5-15',
                    amenities: ['AC', 'Extra Space', 'Phone Charger'],
                    pricing: {
                        price: Math.round((basePrice * 1.8) * 10) / 10,
                        total_price: Math.round((basePrice * 1.8 * 1.8) * 10) / 10,
                        currency: API_CONFIG.DEFAULT_CURRENCY
                    },
                    image: 'https://example.com/xl-taxi.jpg'
                }
            ]
        },
        message: 'Using mock data',
        timestamp: new Date().toISOString()
    };
}

// Helper function to convert degrees to radians
function toRad(degrees) {
    return degrees * Math.PI / 180;
}

// Log that the API module is loaded
console.log('API module loaded');
