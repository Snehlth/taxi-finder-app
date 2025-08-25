document.addEventListener('DOMContentLoaded', function() {
    // Get all navigation links and logo
    const navLinks = document.querySelectorAll('.main-nav a');
    const logoLink = document.querySelector('header .logo');
    const headerHeight = document.querySelector('.main-header').offsetHeight;
    
    // Function to update active link
    function setActiveLink() {
        // Get current section from URL hash
        const currentHash = window.location.hash || '#home';
        
        // Remove active class from all nav links
        navLinks.forEach(link => {
            link.classList.remove('active');
            
            // Check if link's href matches current hash
            if (link.getAttribute('href') === currentHash) {
                link.classList.add('active');
            }
        });
        
        // Scroll to the target section
        if (currentHash && currentHash !== '#') {
            const targetSection = document.querySelector(currentHash);
            if (targetSection) {
                window.scrollTo({
                    top: targetSection.offsetTop - headerHeight,
                    behavior: 'smooth'
                });
            }
        } else {
            // Scroll to top for home
            window.scrollTo({
                top: 0,
                behavior: 'smooth'
            });
        }
    }
    
    // Handle navigation for both logo and nav links
    function handleNavigation(e, target) {
        e.preventDefault();
        const targetId = target.getAttribute('href');
        
        // Update URL hash
        window.location.hash = targetId;
        
        // Close mobile menu if open
        const mobileMenu = document.querySelector('.mobile-menu');
        const mainNav = document.querySelector('.main-nav');
        if (mobileMenu && mainNav.classList.contains('active')) {
            mobileMenu.click();
        }
    }
    
    // Set active link on page load
    setActiveLink();
    
    // Update active link when URL hash changes
    window.addEventListener('hashchange', setActiveLink);
    
    // Add click event listeners to all nav links
    navLinks.forEach(link => {
        link.addEventListener('click', (e) => handleNavigation(e, link));
    });
    
    // Add click event listener to logo
    if (logoLink) {
        logoLink.addEventListener('click', (e) => {
            e.preventDefault();
            window.location.hash = '#home';
            window.scrollTo({
                top: 0,
                behavior: 'smooth'
            });
            
            // Close mobile menu if open
            const mobileMenu = document.querySelector('.mobile-menu');
            const mainNav = document.querySelector('.main-nav');
            if (mobileMenu && mainNav.classList.contains('active')) {
                mobileMenu.click();
            }
        });
    }
});
