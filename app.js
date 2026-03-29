
// 🔥 Firebase Imports
import { initializeApp } from "https://www.gstatic.com/firebasejs/10.12.0/firebase-app.js";
import { getAuth, createUserWithEmailAndPassword, signInWithEmailAndPassword, signOut, onAuthStateChanged } 
from "https://www.gstatic.com/firebasejs/10.12.0/firebase-auth.js";

import { getDatabase, ref, push, onValue, update, remove, set } 
from "https://www.gstatic.com/firebasejs/10.12.0/firebase-database.js";

// 🔥 Config
const firebaseConfig = {
  apiKey: "AIzaSyAS_nHPJim5vx7K5lVGNFYXUeI6dO_Pejk",
  authDomain: "ecommerce-website-a6697.firebaseapp.com",
  databaseURL: "https://ecommerce-website-a6697-default-rtdb.firebaseio.com",
  projectId: "ecommerce-website-a6697",
  storageBucket: "ecommerce-website-a6697.appspot.com",
  messagingSenderId: "970892160405",
  appId: "1:970892160405:web:a988876c7eba61f457da9c"
};

const app = initializeApp(firebaseConfig);
const auth = getAuth(app);
const db = getDatabase(app);

let editId = null;

// 🔥 DOM Elements
const authPage = document.getElementById("auth-page");
const mainApp = document.getElementById("main-app");
const productsGrid = document.getElementById("products-grid");
const adminModal = document.getElementById("admin-modal");

// --- Helper: Show Popup ---
function showPopup(msg) {
    const div = document.createElement("div");
    div.className = "popup";
    div.innerText = msg;
    document.body.appendChild(div);
    setTimeout(() => div.remove(), 2500);
}

// --- Auth Tabs Switching ---
window.switchTab = (tab) => {
    const loginForm = document.getElementById("login-form");
    const signupForm = document.getElementById("signup-form");
    const btns = document.querySelectorAll(".tab-btn");

    if (tab === 'login') {
        loginForm.classList.remove("hidden");
        signupForm.classList.add("hidden");
        btns[0].classList.add("active");
        btns[1].classList.remove("active");
    } else {
        loginForm.classList.add("hidden");
        signupForm.classList.remove("hidden");
        btns[0].classList.remove("active");
        btns[1].classList.add("active");
    }
};

// --- Admin Functions ---
window.openAdmin = () => adminModal.classList.remove("hidden");
window.closeAdmin = () => {
    adminModal.classList.add("hidden");
    resetAdminForm();
};

window.switchAdminTab = (tab) => {
    const addTab = document.getElementById("admin-add-tab");
    const listTab = document.getElementById("admin-list-tab");
    const addBtn = document.getElementById("tab-add-btn");
    const listBtn = document.getElementById("tab-list-btn");

    if (tab === 'add') {
        addTab.classList.remove("hidden");
        listTab.classList.add("hidden");
        addBtn.classList.add("active");
        listBtn.classList.remove("active");
    } else {
        addTab.classList.add("hidden");
        listTab.classList.remove("hidden");
        addBtn.classList.remove("active");
        listBtn.classList.add("active");
        renderAdminList();
    }
};

// --- Firebase Auth Logic ---
window.handleSignup = async () => {
    const email = document.getElementById("signup-email").value;
    const pass = document.getElementById("signup-password").value;
    if (!email || !pass) return showPopup("Fill all fields");

    try {
        await createUserWithEmailAndPassword(auth, email, pass);
        showPopup("Account Created 🎉");
    } catch (e) { showPopup(e.message); }
};

window.handleLogin = async () => {
    const email = document.getElementById("login-email").value;
    const pass = document.getElementById("login-password").value;
    if (!email || !pass) return showPopup("Fill all fields");

    try {
        await signInWithEmailAndPassword(auth, email, pass);
        showPopup("Welcome Back! ✅");
    } catch (e) { showPopup(e.message); }
};

window.handleLogout = () => signOut(auth);

onAuthStateChanged(auth, (user) => {
    if (user) {
        authPage.classList.add("hidden");
        mainApp.classList.remove("hidden");
        document.getElementById("user-email-nav").innerText = user.email;
        loadProducts();
    } else {
        authPage.classList.remove("hidden");
        mainApp.classList.add("hidden");
    }
});

// --- Product CRUD ---
function loadProducts() {
    onValue(ref(db, "products"), (snap) => {
        const products = snap.val() || {};
        renderProducts(products);
        document.getElementById("stat-products").innerText = Object.keys(products).length;
        document.getElementById("p-count").innerText = Object.keys(products).length;
    });
}

function renderProducts(products) {
    productsGrid.innerHTML = "";
    Object.entries(products).forEach(([id, p]) => {
        const card = document.createElement("div");
        card.className = "product-card";
        card.innerHTML = `
            <div class="product-img-placeholder">
                ${p.imageUrl ? `<img src="${p.imageUrl}" alt="${p.name}" />` : (p.emoji || '📦')}
            </div>
            <div class="product-body">
                <div class="product-category">${p.cat || 'General'}</div>
                <h3 class="product-name">${p.name}</h3>
                <p class="product-desc">${p.desc || ''}</p>
                <div class="product-footer">
                    <span class="product-price">PKR ${p.price}</span>
                    <button class="btn-cart" onclick="alert('Added to cart!')">Buy Now</button>
                </div>
            </div>
        `;
        productsGrid.appendChild(card);
    });
}

function renderAdminList() {
    const listDiv = document.getElementById("admin-product-list");
    onValue(ref(db, "products"), (snap) => {
        const products = snap.val() || {};
        listDiv.innerHTML = "";
        Object.entries(products).forEach(([id, p]) => {
            const item = document.createElement("div");
            item.className = "admin-item";
            item.innerHTML = `
                <div class="a-thumb">
                    ${p.imageUrl ? `<img src="${p.imageUrl}" alt="${p.name}" />` : (p.emoji || '📦')}
                </div>
                <div class="a-info">
                    <div class="aname">${p.name}</div>
                    <div class="aprice">Rs. ${p.price}</div>
                </div>
                <div class="a-actions">
                    <button class="btn-edit" id="edit-${id}">Edit</button>
                    <button class="btn-del" id="del-${id}">Del</button>
                </div>
            `;
            listDiv.appendChild(item);
            item.querySelector(`#edit-${id}`).onclick = () => prepareEdit(id, p);
            item.querySelector(`#del-${id}`).onclick = () => deleteProduct(id);
        });
    });
}

function prepareEdit(id, p) {
    editId = id;
    document.getElementById("p-name").value = p.name;
    document.getElementById("p-price").value = p.price;
    document.getElementById("p-desc").value = p.desc || "";
    document.getElementById("p-cat").value = p.cat || "";
    document.getElementById("p-emoji").value = p.emoji || "";
    document.getElementById("p-img").value = p.imageUrl || ""; // ✅ new
    document.getElementById("save-btn").innerText = "Update Product";
    switchAdminTab('add');
}

window.saveProduct = async () => {
    const productData = {
        name: document.getElementById("p-name").value,
        price: Number(document.getElementById("p-price").value),
        desc: document.getElementById("p-desc").value,
        cat: document.getElementById("p-cat").value,
        emoji: document.getElementById("p-emoji").value,
        imageUrl: document.getElementById("p-img").value // ✅ new
    };

    if (!productData.name || !productData.price) return showPopup("Name & Price required");

    try {
        if (editId) {
            await update(ref(db, "products/" + editId), productData);
            showPopup("Updated! 🔄");
        } else {
            await push(ref(db, "products"), productData);
            showPopup("Added! 🛒");
        }
        closeAdmin();
    } catch (e) { showPopup(e.message); }
};

function deleteProduct(id) {
    if (confirm("Delete this product?")) {
        remove(ref(db, "products/" + id)).then(() => showPopup("Deleted 🗑"));
    }
}

function resetAdminForm() {
    editId = null;
    document.getElementById("p-name").value = "";
    document.getElementById("p-price").value = "";
    document.getElementById("p-desc").value = "";
    document.getElementById("p-cat").value = "";
    document.getElementById("p-emoji").value = "";
    document.getElementById("p-img").value = ""; // ✅ new
    document.getElementById("save-btn").innerText = "➕ Add Product";
}


