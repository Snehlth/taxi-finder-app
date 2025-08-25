document.addEventListener('DOMContentLoaded', function() {
    const typewriterText = document.getElementById('typewriter-text');
    const text = "Book Your Ride in 30 Seconds";
    let index = 0;
    const speed = 70; // Typing speed in milliseconds

    function type() {
        if (index <= text.length) {
            typewriterText.textContent = text.substring(0, index);
            index++;
            
            // Add some randomness to make it look more natural
            const randomSpeed = Math.random() * 50 + speed;
            setTimeout(type, randomSpeed);
        }
    }

    // Start the typing effect after a short delay
    setTimeout(type, 1000);
});
