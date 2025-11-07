document.getElementById("login-button").addEventListener('click', function(event) {
    event.preventDefault();
    console.log("click");

    // Input section
    const inputsEmail = document.getElementById('Email-input').value.trim();
    const inputPasswd = document.getElementById('password-input').value.trim();

    console.log(inputsEmail);
    console.log(inputPasswd);

    // Very simple checks
    if (!inputsEmail.includes('@')) {
        alert("❌ Please enter a valid email that contains '@'");
        return;
    }

    if (!/^[0-9]+$/.test(inputPasswd)) {
        alert("❌ Make sure your PIN is numeric.");
        return;
    }

    // If both are valid
    alert("✅ Validation passed!");
    window.location.href = "/backendarea/payment-area.html";
});
