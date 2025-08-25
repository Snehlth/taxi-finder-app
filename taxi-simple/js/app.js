document.addEventListener('DOMContentLoaded', () => {
    // Mobile menu toggle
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
            if (window.pageYOffset > 300) {
                backToTopBtn.classList.add('show');
            } else {
                backToTopBtn.classList.remove('show');
            }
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
            e.preventDefault();
            const targetId = this.getAttribute('href');
            
            if (targetId === '#') return;
            
            const targetElement = document.querySelector(targetId);
            
            if (targetElement) {
                window.scrollTo({
                    top: targetElement.offsetTop - 80,
                    behavior: 'smooth'
                });
                
                // Close mobile menu if open
                if (mainNav && mainNav.classList.contains('active')) {
                    mainNav.classList.remove('active');
                    mobileMenuBtn.classList.remove('active');
                }
            }
        });
    });

    // Handle trip type toggle
    const tripTypeRadios = document.querySelectorAll('input[name="trip-type"]');
    const returnFields = document.getElementById('return-fields');
    
    if (tripTypeRadios.length && returnFields) {
        tripTypeRadios.forEach(radio => {
            radio.addEventListener('change', () => {
                if (radio.value === 'roundtrip') {
                    returnFields.style.display = 'block';
                } else {
                    returnFields.style.display = 'none';
                }
            });
        });
    }

    // Initialize date picker with min date as today
    const today = new Date().toISOString().split('T')[0];
    const dateInput = document.getElementById('date');
    const returnDateInput = document.getElementById('return-date');
    
    if (dateInput) {
        dateInput.min = today;
        dateInput.value = today;
        
        // Set return date to tomorrow by default
        if (returnDateInput) {
            const tomorrow = new Date();
            tomorrow.setDate(tomorrow.getDate() + 1);
            returnDateInput.min = tomorrow.toISOString().split('T')[0];
            returnDateInput.value = tomorrow.toISOString().split('T')[0];
            
            // Update return date min when departure date changes
            dateInput.addEventListener('change', () => {
                const selectedDate = new Date(dateInput.value);
                const nextDay = new Date(selectedDate);
                nextDay.setDate(selectedDate.getDate() + 1);
                
                returnDateInput.min = nextDay.toISOString().split('T')[0];
                
                // If return date is before new min date, update it
                if (new Date(returnDateInput.value) < nextDay) {
                    returnDateInput.value = nextDay.toISOString().split('T')[0];
                }
            });
        }
    }

    // Initialize time picker with current time + 1 hour
    const now = new Date();
    const hours = String(now.getHours() + 1).padStart(2, '0');
    const minutes = String(now.getMinutes()).padStart(2, '0');
    const timeInput = document.getElementById('time');
    
    if (timeInput) {
        timeInput.value = `${hours}:${minutes}`;
    }

    // Handle form submission
    const searchForm = document.getElementById('searchForm');
    
    if (searchForm) {
        searchForm.addEventListener('submit', async (e) => {
            e.preventDefault();
            
            const formData = new FormData(searchForm);
            const searchParams = new URLSearchParams();
            
            // Add form data to search params
            for (const [key, value] of formData.entries()) {
                searchParams.append(key, value);
            }
            
            // Add additional data
            const pickup = document.getElementById('pickup').value;
            const dropoff = document.getElementById('dropoff').value;
            const date = document.getElementById('date').value;
            const time = document.getElementById('time').value;
            const passengers = document.getElementById('passengers').value;
            const vehicleType = document.querySelector('input[name="vehicle-type"]:checked')?.value || 'standard';
            const specialRequests = document.getElementById('special-requests').value;
            const isRoundTrip = document.querySelector('input[name="trip-type"]:checked')?.value === 'roundtrip';
            
            // Validate required fields
            if (!pickup || !dropoff || !date || !time) {
                alert('Please fill in all required fields');
                return;
            }
            
            // Show loading state
            const submitBtn = searchForm.querySelector('button[type="submit"]');
            const originalBtnText = submitBtn.innerHTML;
            submitBtn.disabled = true;
            submitBtn.innerHTML = '<i class="fas fa-spinner fa-spin"></i> Searching...';
            
            try {
                // Here you would typically make an API call to search for taxis
                // For now, we'll just simulate a delay and show the results
                await new Promise(resolve => setTimeout(resolve, 1500));
                
                // Scroll to results
                const resultsSection = document.getElementById('taxis');
                if (resultsSection) {
                    window.scrollTo({
                        top: resultsSection.offsetTop - 100,
                        behavior: 'smooth'
                    });
                }
                
                // Show success message (in a real app, you would show actual results)
                const routeInfo = document.getElementById('route-info');
                if (routeInfo) {
                    routeInfo.innerHTML = `
                        <div class="route-summary">
                            <h3>Your Trip Details</h3>
                            <p><strong>From:</strong> ${pickup}</p>
                            <p><strong>To:</strong> ${dropoff}</p>
                            <p><strong>Date & Time:</strong> ${new Date(date).toLocaleDateString()} at ${time}</p>
                            ${isRoundTrip ? `<p><strong>Return:</strong> ${document.getElementById('return-date').value} at ${document.getElementById('return-time').value}</p>` : ''}
                            <p><strong>Passengers:</strong> ${passengers}</p>
                            <p><strong>Vehicle Type:</strong> ${vehicleType.charAt(0).toUpperCase() + vehicleType.slice(1)}</p>
                            ${specialRequests ? `<p><strong>Special Requests:</strong> ${specialRequests}</p>` : ''}
                        </div>
                    `;
                }
                
                // Show mock results
                const taxisList = document.getElementById('taxis-list');
                if (taxisList) {
                    taxisList.innerHTML = `
                        <div class="taxi-option">
                            <div class="taxi-info">
                                <i class="fas fa-car"></i>
                                <div>
                                    <h4>Standard Taxi</h4>
                                    <p>Up to 4 passengers</p>
                                </div>
                            </div>
                            <div class="taxi-price">
                                <span class="price">$25.00</span>
                                <button class="btn btn-primary">Book Now</button>
                            </div>
                        </div>
                        <div class="taxi-option">
                            <div class="taxi-info">
                                <i class="fas fa-van-shuttle"></i>
                                <div>
                                    <h4>XL Taxi</h4>
                                    <p>Up to 6 passengers</p>
                                </div>
                            </div>
                            <div class="taxi-price">
                                <span class="price">$35.00</span>
                                <button class="btn btn-primary">Book Now</button>
                            </div>
                        </div>
                        <div class="taxi-option">
                            <div class="taxi-info">
                                <i class="fas fa-car-side"></i>
                                <div>
                                    <h4>Premium Taxi</h4>
                                    <p>Luxury vehicle</p>
                                </div>
                            </div>
                            <div class="taxi-price">
                                <span class="price">$50.00</span>
                                <button class="btn btn-primary">Book Now</button>
                            </div>
                        </div>
                    `;
                }
                
            } catch (error) {
                console.error('Error searching for taxis:', error);
                alert('An error occurred while searching for taxis. Please try again.');
            } finally {
                // Reset button state
                submitBtn.disabled = false;
                submitBtn.innerHTML = originalBtnText;
            }
        });
    }

    // Handle clear input buttons
    document.querySelectorAll('.clear-input').forEach(btn => {
        btn.addEventListener('click', () => {
            const input = btn.parentElement.querySelector('input');
            if (input) {
                input.value = '';
                input.focus();
            }
        });
    });

    // Handle input focus/blur for styling
    const formInputs = document.querySelectorAll('.form-group input, .form-group select, .form-group textarea');
    formInputs.forEach(input => {
        input.addEventListener('focus', () => {
            input.parentElement.classList.add('focused');
        });
        
        input.addEventListener('blur', () => {
            input.parentElement.classList.remove('focused');
        });
    });
});
