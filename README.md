# Student  Portal

<!DOCTYPE html>




<html lang="en">
<head>
<meta charset="UTF-8">
<meta name="viewport" content="width=device-width, initial-scale=1.0">
<title>Student Results Portal</title>




<!-- Cropper.js CSS -->




<link rel="stylesheet" href="https://cdnjs.cloudflare.com/ajax/libs/cropperjs/1.5.12/cropper.min.css">




<style>
* { margin: 0; padding: 0; box-sizing: border-box; }




body {
    font-family: 'Arial', sans-serif;
    background: linear-gradient(135deg, #1e3c72 0%, #2a5298 50%, #3b7dd8 100%);
    display: flex;
    justify-content: center;
    align-items: center;
    min-height: 100vh;
    padding: 20px;
}




.container {
    background: white;
    border-radius: 20px;
    box-shadow: 0 20px 60px rgba(0, 0, 0, 0.3);
    overflow: hidden;
    max-width: 1000px;
    width: 100%;
    display: flex;
    min-height: 550px;
}




.welcome-section {
    background: linear-gradient(135deg, #4facfe 0%, #00f2fe 50%, #43e97b 100%);
    flex: 1;
    padding: 60px 40px;
    display: flex;
    flex-direction: column;
    justify-content: center;
    align-items: center;
    text-align: center;
    color: white;
}




.welcome-section h1 {
    font-size: 32px;
    margin-bottom: 20px;
    text-shadow: 2px 2px 4px rgba(0, 0, 0, 0.2);
}




.welcome-section p {
    font-size: 18px;
    opacity: 0.95;
}




.login-section {
    flex: 1;
    padding: 50px 60px;
    display: flex;
    flex-direction: column;
    justify-content: center;
    overflow-y: auto;
    max-height: 90vh;
}




.login-title {
    text-align: center;
    font-size: 28px;
    font-weight: bold;
    margin-bottom: 30px;
    color: #333;
}




.tabs {
    display: flex;
    gap: 10px;
    margin-bottom: 30px;
}




.tab {
    flex: 1;
    padding: 12px;
    border: 2px solid #4facfe;
    background: white;
    color: #4facfe;
    cursor: pointer;
    border-radius: 10px;
    font-weight: bold;
    transition: all 0.3s;
}




.tab:hover {
    background: #e6f7ff;
}




.tab.active {
    background: #4facfe;
    color: white;
}




.hidden {
    display: none;
}




input, button {
    width: 100%;
    padding: 15px;
    margin-bottom: 15px;
    border-radius: 10px;
    border: 1px solid #ddd;
    font-size: 14px;
}




input:focus {
    outline: none;
    border-color: #4facfe;
    box-shadow: 0 0 0 3px rgba(79, 172, 254, 0.1);
}




button {
    background: #4facfe;
    color: white;
    border: none;
    font-weight: bold;
    cursor: pointer;
    transition: background 0.3s;
}




button:hover {
    background: #3a9ae8;
}




button:disabled {
    background: #ccc;
    cursor: not-allowed;
}




.btn-secondary {
    background: #6c757d;
}




.btn-secondary:hover {
    background: #5a6268;
}




.btn-danger {
    background: #dc3545;
}




.btn-danger:hover {
    background: #c82333;
}




#cropperContainer {
    margin-top: 20px;
}




#imageToCrop {
    max-width: 100%;
    height: auto;
}




.result-marks {
    background: #f8f9fa;
    padding: 20px;
    border-radius: 10px;
    margin-bottom: 20px;
}




.result-marks ul {
    list-style: none;
}




.result-marks li {
    padding: 8px;
    border-bottom: 1px solid #dee2e6;
    display: flex;
    justify-content: space-between;
}




.result-marks li:last-child {
    border-bottom: none;
}




.result-summary {
    background: #4facfe;
    color: white;
    padding: 20px;
    border-radius: 10px;
    text-align: center;
}




.result-summary p {
    margin: 10px 0;
    font-size: 18px;
    font-weight: bold;
}




#studentPhoto {
    width: 120px;
    height: 120px;
    border-radius: 50%;
    margin: 0 auto 20px;
    display: block;
    border: 4px solid #4facfe;
    object-fit: cover;
}




hr {
    margin: 30px 0;
    border: none;
    border-top: 2px solid #eee;
}




.section-title {
    font-size: 20px;
    font-weight: bold;
    margin-bottom: 15px;
    color: #333;
}




.admin-section {
    margin-bottom: 30px;
}




@media (max-width: 768px) {
    .container {
        flex-direction: column;
    }
    
    .welcome-section {
        padding: 40px 20px;
    }
    
    .login-section {
        padding: 30px 20px;
    }
}
</style>




</head>




<body>




<div class="container">




<div class="welcome-section">
<h1>WELCOME TO MBOGO COLLEGE SCHOOL</h1>
<p>Login to securely access your results</p>
</div>




<div class="login-section">




<div class="tabs">
<button class="tab active" id="studentTab" onclick="showStudent()">STUDENT</button>
<button class="tab" id="adminTab" onclick="showAdmin()">ADMIN</button>
</div>




<!-- STUDENT LOGIN -->




<div id="studentBox">
<input id="studentEmail" type="email" placeholder="Student Email" autocomplete="email">
<input id="studentPass" type="password" placeholder="Password" autocomplete="current-password">
<button onclick="studentLogin()">LOGIN</button>
</div>




<!-- ADMIN LOGIN -->




<div id="adminBox" class="hidden">
<input id="adminEmail" type="email" placeholder="Admin Email" autocomplete="email">
<input id="adminPass" type="password" placeholder="Admin Password" autocomplete="current-password">
<button onclick="adminLogin()">LOGIN</button>
</div>




<!-- ADMIN PANEL -->




<div id="adminPanel" class="hidden">
<h3 class="login-title">Admin Panel</h3>




<div class="admin-section">
<div class="section-title">Create New Student</div>
<input id="newEmail" type="email" placeholder="Student Email">
<input id="newPass" type="password" placeholder="Student Password (min 6 characters)">
<input id="newPhoto" type="file" accept="image/*" onchange="loadImage()">
<div id="cropperContainer" class="hidden">
<img id="imageToCrop" src="" alt="Image to crop">
<button onclick="cropImage()">Crop and Create Student</button>
</div>
<button id="createBtn" onclick="createStudent()">Create Student</button>
</div>




<hr>




<div class="admin-section">
<div class="section-title">Upload Student Results</div>
<input id="resEmail" type="email" placeholder="Student Email">
<input id="math" type="number" placeholder="Math Marks (0-100)" min="0" max="100">
<input id="eng" type="number" placeholder="English Marks (0-100)" min="0" max="100">
<input id="bio" type="number" placeholder="Biology Marks (0-100)" min="0" max="100">
<input id="phy" type="number" placeholder="Physics Marks (0-100)" min="0" max="100">
<input id="chem" type="number" placeholder="Chemistry Marks (0-100)" min="0" max="100">
<input id="pe" type="number" placeholder="Physical Education Marks (0-100)" min="0" max="100">
<input id="ire" type="number" placeholder="IRE Marks (0-100)" min="0" max="100">
<input id="hist" type="number" placeholder="History Marks (0-100)" min="0" max="100">
<input id="geo" type="number" placeholder="Geography Marks (0-100)" min="0" max="100">
<button onclick="uploadResults()">Upload Results</button>
</div>




<button class="btn-secondary" onclick="adminLogout()">Logout</button>




</div>




<!-- STUDENT RESULT -->




<div id="resultCard" class="hidden">
<h3 class="login-title">Your Results</h3>
<img id="studentPhoto" src="" alt="Student Photo">
<div class="result-marks">
<ul id="marks"></ul>
</div>
<div class="result-summary">
<p id="total"></p>
<p id="grade"></p>
<p id="position"></p>
</div>
<button class="btn-secondary" onclick="studentLogout()" style="margin-top: 20px;">Logout</button>
</div>




</div>
</div>




<script>
/* ===== CONFIGURATION ===== */
const ADMIN_EMAIL = "hassanmusanje703@gmail.com";
const ADMIN_PASS = "Icloud4321";




/* ===== TAB SWITCHING ===== */
function showAdmin() {
    document.getElementById("studentBox").classList.add("hidden");
    document.getElementById("adminBox").classList.remove("hidden");
    document.getElementById("resultCard").classList.add("hidden");
    
    document.getElementById("studentTab").classList.remove("active");
    document.getElementById("adminTab").classList.add("active");
}




function showStudent() {
    document.getElementById("adminBox").classList.add("hidden");
    document.getElementById("adminPanel").classList.add("hidden");
    document.getElementById("studentBox").classList.remove("hidden");
    document.getElementById("resultCard").classList.add("hidden");
    
    document.getElementById("adminTab").classList.remove("active");
    document.getElementById("studentTab").classList.add("active");
}




/* ===== IMAGE CROPPING ===== */
let cropper;




function loadImage() {
    let file = document.getElementById("newPhoto").files[0];
    if (!file) return;
    
    // Validate file type
    if (!file.type.startsWith('image/')) {
        alert('Please select an image file');
        return;
    }
    
    // Validate file size (max 5MB)
    if (file.size > 5 * 1024 * 1024) {
        alert('Image size must be less than 5MB');
        return;
    }
    
    let reader = new FileReader();
    reader.onload = function(e) {
        document.getElementById("imageToCrop").src = e.target.result;
        document.getElementById("cropperContainer").classList.remove("hidden");
        document.getElementById("createBtn").classList.add("hidden");
        
        if (cropper) {
            cropper.destroy();
        }
        
        cropper = new Cropper(document.getElementById("imageToCrop"), {
            aspectRatio: 1,
            viewMode: 1,
            autoCropArea: 0.8,
        });
    };
    reader.readAsDataURL(file);
}




/* ===== DATABASE ===== */
let students = JSON.parse(localStorage.getItem("students")) || [];
let results = JSON.parse(localStorage.getItem("results")) || [];




/* ===== VALIDATION HELPERS ===== */
function validateEmail(email) {
    const re = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    return re.test(email);
}




function validatePassword(password) {
    return password && password.length >= 6;
}




function validateMarks(...marks) {
    return marks.every(mark => {
        const num = Number(mark);
        return !isNaN(num) && num >= 0 && num <= 100;
    });
}




/* ===== ADMIN FUNCTIONS ===== */
function adminLogin() {
    const email = document.getElementById("adminEmail").value.trim();
    const pass = document.getElementById("adminPass").value;
    
    if (!email || !pass) {
        alert("Please fill in all fields");
        return;
    }
    
    if (email === ADMIN_EMAIL && pass === ADMIN_PASS) {
        document.getElementById("adminPanel").classList.remove("hidden");
        document.getElementById("adminBox").classList.add("hidden");
    } else {
        alert("Access Denied: Invalid credentials");
    }
}




function adminLogout() {
    document.getElementById("adminPanel").classList.add("hidden");
    document.getElementById("adminBox").classList.remove("hidden");
    document.getElementById("adminEmail").value = "";
    document.getElementById("adminPass").value = "";
}




function createStudent() {
    const email = document.getElementById("newEmail").value.trim();
    const password = document.getElementById("newPass").value;
    const photoFile = document.getElementById("newPhoto").files[0];
    
    // Validation
    if (!email || !password) {
        alert("Please fill in all fields");
        return;
    }
    
    if (!validateEmail(email)) {
        alert("Please enter a valid email address");
        return;
    }
    
    if (!validatePassword(password)) {
        alert("Password must be at least 6 characters long");
        return;
    }
    
    if (!photoFile) {
        alert("Please select a student photo");
        return;
    }
    
    // Check if student already exists
    if (students.find(s => s.email === email)) {
        alert("A student with this email already exists");
        return;
    }
    
    alert("Please crop the image before creating the student");
}




function cropImage() {
    if (!cropper) {
        alert("No image loaded");
        return;
    }
    
    const email = document.getElementById("newEmail").value.trim();
    const password = document.getElementById("newPass").value;
    
    // Re-validate before creating
    if (!validateEmail(email) || !validatePassword(password)) {
        alert("Please ensure email and password are valid");
        return;
    }
    
    let canvas = cropper.getCroppedCanvas({
        width: 300,
        height: 300,
    });
    
    let photo = canvas.toDataURL('image/jpeg', 0.8);
    
    let expiry = new Date();
    expiry.setFullYear(expiry.getFullYear() + 2);
    
    students.push({
        email: email,
        password: password,
        photo: photo,
        expiry: expiry.toISOString()
    });
    
    localStorage.setItem("students", JSON.stringify(students));
    
    alert("Student created successfully!");
    
    // Reset form
    document.getElementById("newEmail").value = "";
    document.getElementById("newPass").value = "";
    document.getElementById("newPhoto").value = "";
    document.getElementById("cropperContainer").classList.add("hidden");
    document.getElementById("createBtn").classList.remove("hidden");
    
    cropper.destroy();
    cropper = null;
}




function uploadResults() {
    const email = document.getElementById("resEmail").value.trim();
    const math = document.getElementById("math").value;
    const eng = document.getElementById("eng").value;
    const bio = document.getElementById("bio").value;
    const phy = document.getElementById("phy").value;
    const chem = document.getElementById("chem").value;
    const pe = document.getElementById("pe").value;
    const ire = document.getElementById("ire").value;
    const hist = document.getElementById("hist").value;
    const geo = document.getElementById("geo").value;
    
    // Validation
    if (!email) {
        alert("Please enter student email");
        return;
    }
    
    if (!validateEmail(email)) {
        alert("Please enter a valid email address");
        return;
    }
    
    if (!validateMarks(math, eng, bio, phy, chem, pe, ire, hist, geo)) {
        alert("All marks must be numbers between 0 and 100");
        return;
    }
    
    // Check if student exists
    if (!students.find(s => s.email === email)) {
        alert("Student not found. Please create the student first.");
        return;
    }
    
    const total = +math + +eng + +bio + +phy + +chem + +pe + +ire + +hist + +geo;
    
    const grade = 
        total >= 720 ? "A" :
        total >= 540 ? "B" :
        total >= 360 ? "C" :
        total >= 180 ? "D" : "E";
    
    // Check if results already exist for this student
    const existingIndex = results.findIndex(r => r.email === email);
    
    const resultData = {
        email: email,
        math: +math,
        eng: +eng,
        bio: +bio,
        phy: +phy,
        chem: +chem,
        pe: +pe,
        ire: +ire,
        hist: +hist,
        geo: +geo,
        total: total,
        grade: grade
    };
    
    if (existingIndex !== -1) {
        // Update existing results
        results[existingIndex] = resultData;
        alert("Results updated successfully!");
    } else {
        // Add new results
        results.push(resultData);
        alert("Results uploaded successfully!");
    }
    
    localStorage.setItem("results", JSON.stringify(results));
    rankStudents();
    
    // Clear form
    document.getElementById("resEmail").value = "";
    document.getElementById("math").value = "";
    document.getElementById("eng").value = "";
    document.getElementById("bio").value = "";
    document.getElementById("phy").value = "";
    document.getElementById("chem").value = "";
    document.getElementById("pe").value = "";
    document.getElementById("ire").value = "";
    document.getElementById("hist").value = "";
    document.getElementById("geo").value = "";
}




/* ===== RANKING ===== */
function rankStudents() {
    results.sort((a, b) => b.total - a.total);
    results.forEach((r, i) => {
        r.position = i + 1;
    });
    localStorage.setItem("results", JSON.stringify(results));
}




/* ===== STUDENT FUNCTIONS ===== */
function studentLogin() {
    const email = document.getElementById("studentEmail").value.trim();
    const pass = document.getElementById("studentPass").value;
    
    if (!email || !pass) {
        alert("Please fill in all fields");
        return;
    }
    
    const student = students.find(x => x.email === email && x.password === pass);
    
    if (!student) {
        alert("Invalid email or password");
        return;
    }
    
    if (new Date() > new Date(student.expiry)) {
        alert("Your account has expired. Please contact the administrator.");
        return;
    }
    
    const result = results.find(x => x.email === email);
    
    if (!result) {
        alert("No results found for your account");
        return;
    }
    
    // Show results
    document.getElementById("studentBox").classList.add("hidden");
    document.getElementById("resultCard").classList.remove("hidden");
    
    document.getElementById("studentPhoto").src = student.photo;
    
    document.getElementById("marks").innerHTML = `
        <li><span>Mathematics:</span> <strong>${result.math}/100</strong></li>
        <li><span>English:</span> <strong>${result.eng}/100</strong></li>
        <li><span>Biology:</span> <strong>${result.bio}/100</strong></li>
        <li><span>Physics:</span> <strong>${result.phy}/100</strong></li>
        <li><span>Chemistry:</span> <strong>${result.chem}/100</strong></li>
        <li><span>Physical Education:</span> <strong>${result.pe}/100</strong></li>
        <li><span>IRE:</span> <strong>${result.ire}/100</strong></li>
        <li><span>History:</span> <strong>${result.hist}/100</strong></li>
        <li><span>Geography:</span> <strong>${result.geo}/100</strong></li>
    `;
    
    document.getElementById("total").innerText = `Total: ${result.total}/900`;
    document.getElementById("grade").innerText = `Grade: ${result.grade}`;
    document.getElementById("position").innerText = `Position: ${result.position}`;
}




function studentLogout() {
    document.getElementById("resultCard").classList.add("hidden");
    document.getElementById("studentBox").classList.remove("hidden");
    document.getElementById("studentEmail").value = "";
    document.getElementById("studentPass").value = "";
}




// Re-rank students on page load
rankStudents();
</script>




<!-- Cropper.js JS -->




<script src="https://cdnjs.cloudflare.com/ajax/libs/cropperjs/1.5.12/cropper.min.js"></script>




</body>
</html>

This project was built with [Lovable](https://lovable.dev).

**Live app**: https://mcsanalytics.lovable.app

## Build with Lovable

Continue developing this project in the [Lovable editor](https://lovable.dev/projects/11869240-6bd9-44a9-8396-f635a3558575).

- **Ship faster**: describe what you want to build and Lovable handles the code.
- **Stay in sync**: every change made in Lovable is committed straight to this repository.
- **Full ownership**: this code is yours. Push to `main` on GitHub and your changes sync back into Lovable, ready for your next prompt.

## Development

Prefer working locally? You need Node.js and npm — [install with nvm](https://github.com/nvm-sh/nvm#installing-and-updating).

```sh
git clone <this-repository-url>
cd <repository-name>
npm i
npm run dev
```
