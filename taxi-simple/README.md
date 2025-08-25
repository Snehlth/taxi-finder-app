# Taxi Finder App

A modern, responsive taxi booking application that integrates with the Booking.com Taxi API to provide real-time taxi availability, pricing, and booking functionality.

## Features

- 🚖 Real-time taxi availability and pricing
- 🗺️ Interactive location search with autocomplete
- 🔄 Support for both one-way and round trips
- 📱 Responsive design that works on all devices
- ⚡ Fast and lightweight with vanilla JavaScript
- 🎨 Modern and clean user interface

## Getting Started

### Prerequisites

- A web browser (Chrome, Firefox, Safari, or Edge)
- An API key from [RapidAPI's Booking.com Taxi API](https://rapidapi.com/booking-com/api/booking-com-taxi/)

### Installation

1. Clone the repository or download the source code
2. Open `js/api.js` in a text editor
3. Replace `'YOUR_API_KEY'` with your actual RapidAPI key:
   ```javascript
   const API_CONFIG = {
       RAPIDAPI_HOST: 'booking-com-api5.p.rapidapi.com',
       RAPIDAPI_KEY: 'YOUR_API_KEY', // Replace with your actual API key
       DEFAULT_CURRENCY: 'INR',
       DEFAULT_LANGUAGE: 'en'
   };
   ```

### Running the Application

1. Open `index.html` in your web browser
2. Or, for better development experience, use a local server:
   - Install Node.js if you haven't already
   - Install the `http-server` package: `npm install -g http-server`
   - Navigate to the project directory and run: `http-server`
   - Open `http://localhost:8080` in your browser

## Usage

1. **Search for Taxis**
   - Enter your pickup and dropoff locations
   - Select trip type (One Way or Round Trip)
   - Choose pickup date and time (and return time for round trips)
   - Click "Find Taxi"

2. **View Available Taxis**
   - See the route summary with distance and estimated time
   - Browse available taxi options with pricing
   - View taxi details including type, capacity, and features

3. **Book a Taxi**
   - Click "Book Now" on your preferred taxi
   - Review the booking confirmation
   - Your driver will be on the way!

## API Integration

This app uses the following endpoints from the Booking.com Taxi API:

- `find-location`: Search for locations by text query
- `oneway-trip`: Get fares for one-way trips
- `round-trip`: Get fares for round trips
- `get-direction`: Get route details between two points
- `find-taxi`: List available taxis for a trip

## Customization

### Styling
- Edit `css/styles.css` to customize the look and feel
- Update colors, fonts, and spacing in the `:root` variables

### Configuration
- Modify `js/api.js` to change default settings:
  - `DEFAULT_CURRENCY`: Default currency for pricing (e.g., 'INR', 'USD')
  - `DEFAULT_LANGUAGE`: Default language for API responses

## Troubleshooting

- **No taxis available**: Try adjusting your search criteria or checking the console for errors
- **API errors**: Verify your RapidAPI key is correct and has sufficient quota
- **Location not found**: Try being more specific with your location search

## License

This project is open source and available under the [MIT License](LICENSE).

## Acknowledgments

- [Booking.com Taxi API](https://rapidapi.com/booking-com/api/booking-com-taxi/)
- [Font Awesome](https://fontawesome.com/) for icons
- [Google Fonts](https://fonts.google.com/) for typography
