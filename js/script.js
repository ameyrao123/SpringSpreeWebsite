
// =========================================
// 1. HAMBURGER MENU
// =========================================

const menuToggle = document.getElementById("menuToggle");
const navigation = document.getElementById("navigation");

if (menuToggle && navigation) {
    menuToggle.addEventListener("click", function () {

        navigation.classList.toggle("active");
        menuToggle.classList.toggle("active");

        const isOpen = navigation.classList.contains("active");
        menuToggle.setAttribute("aria-expanded", isOpen);

    });
}




// =========================================
// 2. DIGITAL ID CARD REGISTRATION
// =========================================

const idForm = document.getElementById("idRegistrationForm");

if (idForm) {
    idForm.addEventListener("submit", async function (event) {
        event.preventDefault();

        const name = document.getElementById("studentName").value.trim();
        const roll = document.getElementById("rollNumber").value.trim();
        const email = document.getElementById("studentEmail").value.trim();
        const photo = document.getElementById("studentPhoto").files[0];

        if (photo && !photo.type.startsWith("image/")) {
            alert("Please upload a valid photograph.");
            return;
        }

        const formData = new FormData();
        formData.append("name", name);
        formData.append("email", email);
        formData.append("rollNumber", roll);
        if (photo) {
            formData.append("photo", photo);
        }

        try {
            const response = await fetch(
                "http://localhost:8080/api/students/register",
                {
                    method: "POST",
                    body: formData
                }
            );

            const result = await response.json();

            if (!response.ok) {
                alert(result.message || "Registration failed. Please try again.");
                return;
            }

            console.log("Registration response:", result);

            const studentData = {
                id: result.student.id,
                name: result.student.name,
                roll: result.student.rollNumber,
                email: result.student.email
            };

            sessionStorage.setItem(
                "springSpreeStudent",
                JSON.stringify(studentData)
            );

            window.location.href = "id-card.html";

        } catch (error) {
            console.error("Registration error:", error);
            alert("Unable to connect to the server. Please try again.");
        }
    });
}




 // =========================================
 // 3. DISPLAY ID CARD ON NEXT PAGE
 // =========================================

 const generatedId = document.getElementById("generatedId");

 if (generatedId && document.querySelector(".id-result-page")) {
 
     const savedData = sessionStorage.getItem("springSpreeStudent");
 
     if (!savedData) {
         alert("No registration details found. Please register first.");
         window.location.href = "digital-id.html";
 
     } else {
         try {
             const student = JSON.parse(savedData);
 
             document.getElementById("previewName").textContent = student.name;
             document.getElementById("previewRoll").textContent = student.roll;
             document.getElementById("previewEmail").textContent = student.email;
 
             document.getElementById("previewPhoto").src =
                 `http://localhost:8080/api/students/${student.id}/photo`;
 
         } catch (error) {
             console.error(error);
             alert("Unable to load your ID card details.");
             window.location.href = "digital-id.html";
         }
     }
 }
 


// =========================================
// 4. DOWNLOAD DIGITAL ID CARD
// =========================================

const downloadButton = document.getElementById("downloadId");

if (downloadButton) {
    downloadButton.addEventListener("click", async function () {

        const card = document.getElementById("generatedId");

        if (typeof html2canvas === "undefined") {
            alert("Download library could not load. Check your internet connection.");
            return;
        }

        try {
            const canvas = await html2canvas(card, {
                scale: 3,
                backgroundColor: null,
                useCORS: true,
                logging: false,
                onclone: function (clonedDocument) {
                        const clonedCard = clonedDocument.getElementById("generatedId");
                        clonedCard.style.border = "1px solid rgba(70, 100, 170, 0.5)";
                        clonedCard.style.outline = "none";
                }
            });

            const link = document.createElement("a");
            link.download = "Spring-Spree-27-ID.png";
            link.href = canvas.toDataURL("image/png");
            link.click();

        } catch (error) {
            console.error(error);
            alert("Unable to download your ID card. Please try again.");
        }
    });
}
