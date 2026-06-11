 // ================= BASE DE DONNÉES UTILISATEURS INTERNES =================
const USERS = {
    "dg@daakho.com": { password: "DK_Director@2026!", role: "directeur", name: "Directeur" },
    "moussa.diop@daakho.com": { password: "Moussa@DK2026!", role: "client", name: "Moussa Diop (Client)" },
    "awa.ndiaye@daakho.com": { password: "AwaNdiaye#99*", role: "client", name: "Awa Ndiaye (Client)" },
    "amadou.diallo@daakho.com": { password: "Amadou_Diallo$26", role: "client", name: "Amadou Diallo (Client)" },
    "khady.sall@daakho.com": { password: "KhadySall%01!", role: "client", name: "Khady Sall (Client)" }
};

// Liste du mobilier et des équipements de bureau DAAKHO
const MATERIALS_LIST = [
    { id: "ordinateur", name: "Ordinateur / PC", icon: "fa-desktop" },
    { id: "imprimante", name: "Imprimante", icon: "fa-print" },
    { id: "climatiseur", name: "Climatiseur", icon: "fa-snowflake" },
    { id: "internet", name: "Réseau / Wifi", icon: "fa-wifi" },
    { id: "fauteuil", name: "Mobilier / Bureau", icon: "fa-chair" },
    { id: "videoprojecteur", name: "Projecteur / Écran", icon: "fa-video" }
];

// ================= VOS CONFIGURATIONS FIREBASE INTÉGRÉES =================
const firebaseConfig = {
    apiKey: "AIzaSyCfo2Sgrj2OpigPz_kOBqZLrJzv4HpYHDw",
    authDomain: "daakho-maintenance-b26dc.firebaseapp.com",
    projectId: "daakho-maintenance-b26dc",
    storageBucket: "daakho-maintenance-b26dc.firebasestorage.app",
    messagingSenderId: "98601907628",
    appId: "1:98601907628:web:0ee54440247d134e84b609"
};

// Initialisation de Firebase dans l'application
firebase.initializeApp(firebaseConfig);
const db = firebase.firestore();

let currentUser = null;
let selectedMaterialName = null;
let globalTickets = [];

// ÉCOUTE DES DEMANDES EN TEMPS RÉEL SUR LE CLOUD FIRESTORE
db.collection("tickets").orderBy("timestamp", "desc").onSnapshot((snapshot) => {
    globalTickets = [];
    snapshot.forEach((doc) => {
        globalTickets.push({ id: doc.id, ...doc.data() });
    });
    console.log("🔥 Base synchronisée :", globalTickets.length, "tickets récupérés.");
    refreshUI();
}, (error) => {
    console.error("❌ Erreur Firebase Cloud :", error);
});

function refreshUI() {
    if (currentUser) {
        if (currentUser.role === 'client') {
            renderClientTickets();
        } else if (currentUser.role === 'directeur') {
            renderDirecteurTickets();
        }
    }
}

// ================= INITIALISATION APPLICATIVE =================
function initApp() {
    const savedUser = sessionStorage.getItem('daakho_current_user');
    if (savedUser) {
        currentUser = JSON.parse(savedUser);
        if (currentUser.role === 'client') {
            document.getElementById('client-welcome-name').innerText = currentUser.name;
            showScreen('screen-client');
            initMaterialsGrid();
            cancelSelection();
        } else if (currentUser.role === 'directeur') {
            showScreen('screen-directeur');
        }
        refreshUI();
    } else {
        showScreen('screen-login');
    }
}

// ================= NOTIFICATIONS TOAST & INTERFACES =================
function showToast(message, isError = false) {
    const toast = document.getElementById('app-toast');
    const toastMsg = document.getElementById('toast-message');
    const toastIcon = document.getElementById('toast-icon');
    toastMsg.innerText = message;
    if(isError) {
        toast.className = "fixed top-5 left-1/2 -translate-x-1/2 z-[100] w-11/12 max-w-xs bg-red-500 text-white px-5 py-4 rounded-2xl shadow-2xl flex items-center space-x-3 text-xs font-bold border-2 border-slate-900 fade-in";
        toastIcon.className = "fa-solid fa-circle-exclamation text-white text-xl";
    } else {
        toast.className = "fixed top-5 left-1/2 -translate-x-1/2 z-[100] w-11/12 max-w-xs bg-emerald-600 text-white px-5 py-4 rounded-2xl shadow-2xl flex items-center space-x-3 text-xs font-bold border-2 border-slate-900 fade-in";
        toastIcon.className = "fa-solid fa-circle-check text-white text-xl";
    }
    toast.classList.remove('hidden');
    setTimeout(() => { toast.classList.add('hidden'); }, 3500);
}

function showScreen(screenId) {
    document.getElementById('screen-login').classList.add('hidden');
    document.getElementById('screen-client').classList.add('hidden');
    document.getElementById('screen-directeur').classList.add('hidden');
    document.getElementById(screenId).classList.remove('hidden');
    
    if (screenId === 'screen-login') {
        document.body.className = "bg-cyan-500 text-slate-900 antialiased select-none";
    } else {
        document.body.className = screenId === 'screen-client' ? "bg-slate-50 text-slate-900 antialiased select-none" : "bg-white text-slate-900 antialiased select-none";
    }
}

// LOGIQUE DU SYSTÈME DE CONNEXION SÉCURISÉ
document.getElementById('login-form').addEventListener('submit', function(e) {
    e.preventDefault();
    const email = document.getElementById('login-email').value.trim().toLowerCase();
    const pass = document.getElementById('login-password').value;
    
    if (USERS[email] && USERS[email].password === pass) {
        currentUser = USERS[email];
        sessionStorage.setItem('daakho_current_user', JSON.stringify(currentUser));
        
        if (currentUser.role === 'client') {
            document.getElementById('client-welcome-name').innerText = currentUser.name;
            showScreen('screen-client');
            initMaterialsGrid();
            cancelSelection();
        } else if (currentUser.role === 'directeur') {
            showScreen('screen-directeur');
        }
        refreshUI();
        showToast(`Bonjour, ${currentUser.name} !`);
    } else {
        showToast("Identifiants incorrects !", true);
    }
});

function logout() {
    currentUser = null;
    sessionStorage.removeItem('daakho_current_user');
    document.getElementById('login-form').reset();
    showScreen('screen-login');
}

// ================= ZONE INTERACTIVE : CLIENT =================
function initMaterialsGrid() {
    const grid = document.getElementById('materials-grid');
    if (!grid) return;
    grid.innerHTML = '';
    MATERIALS_LIST.forEach(mat => {
        const isSelected = selectedMaterialName === mat.name;
        grid.innerHTML += `
            <div onclick="selectMaterial('${mat.name}')" 
                 class="group relative bg-white p-4 rounded-2xl border ${isSelected ? 'border-cyan-500 ring-4 ring-cyan-500/10 bg-cyan-50/10' : 'border-slate-200 hover:border-slate-300 hover:shadow-md'} flex flex-col items-center text-center justify-center cursor-pointer transition-all duration-200 space-y-3 h-28">
                <div class="w-10 h-10 rounded-xl ${isSelected ? 'bg-cyan-500 text-white' : 'bg-slate-50 text-slate-500 group-hover:bg-cyan-50 group-hover:text-cyan-600'} flex items-center justify-center transition-colors text-lg">
                    <i class="fa-solid ${mat.icon}"></i>
                </div>
                <span class="text-slate-700 font-semibold text-xs ${isSelected ? 'text-cyan-700 font-bold' : ''}">${mat.name}</span>
            </div>`;
    });
}

function selectMaterial(materialName) {
    selectedMaterialName = materialName;
    document.getElementById('inc-material').value = materialName;
    document.getElementById('selected-material-badge').innerText = materialName;
    initMaterialsGrid();
    document.getElementById('pane-description-box').classList.remove('hidden');
}

function cancelSelection() {
    selectedMaterialName = null;
    document.getElementById('pane-description-box').classList.add('hidden');
    document.getElementById('incident-form').reset();
    document.getElementById('inc-material').value = '';
    initMaterialsGrid();
}

// ENREGISTREMENT EN DIRECT DANS LA BASE FIREBASE
document.getElementById('incident-form').addEventListener('submit', function(e) {
    e.preventDefault();
    const material = document.getElementById('inc-material').value;
    const desc = document.getElementById('inc-desc').value.trim();
    const now = new Date();
    const dateStr = now.toLocaleDateString('fr-FR') + " à " + now.toLocaleTimeString('fr-FR', {hour: '2-digit', minute:'2-digit'});

    if (!material || !desc) return;

    db.collection("tickets").add({
        sender: currentUser.name,
        material: material,
        desc: desc,
        date: dateStr,
        status: "En attente",
        timestamp: firebase.firestore.FieldValue.serverTimestamp()
    }).then(() => {
        cancelSelection();
        showToast("Signalement envoyé avec succès !");
    }).catch(err => {
        showToast("Erreur de connexion Cloud !", true);
        console.error(err);
    });
});

function renderClientTickets() {
    const listContainer = document.getElementById('client-tickets-list');
    if (!listContainer) return;
    listContainer.innerHTML = '';
    
    const myTickets = globalTickets.filter(t => t.sender === currentUser.name);
    document.getElementById('ticket-count').innerText = myTickets.length;
    
    if(myTickets.length === 0) {
        listContainer.innerHTML = `<div class="bg-white rounded-xl p-6 text-center text-xs text-slate-400 border border-slate-200">Aucun ticket envoyé pour l'instant.</div>`;
        return;
    }
    
    myTickets.forEach(ticket => {
        let badgeStyle = ticket.status === "En cours de traitement" ? "bg-blue-50 text-blue-700 border-blue-200" : (ticket.status === "Résolu" ? "bg-emerald-50 text-emerald-700 border-emerald-200" : "bg-amber-50 text-amber-700 border-amber-200");
        let dotStyle = ticket.status === "En cours de traitement" ? "bg-blue-500 ring-blue-100" : (ticket.status === "Résolu" ? "bg-emerald-500 ring-emerald-100" : "bg-amber-400 ring-amber-100");
        
        listContainer.innerHTML += `
            <div class="relative bg-white p-4 rounded-xl border border-slate-200/80 shadow-sm space-y-2.5 fade-in">
                <div class="absolute -left-[19px] top-5 w-2.5 h-2.5 rounded-full ${dotStyle} ring-4 z-10"></div>
                <div class="flex justify-between items-start gap-2">
                    <span class="font-bold text-sm text-slate-800">${ticket.material}</span>
                    <span class="px-2 py-0.5 text-[10px] font-bold rounded-md border ${badgeStyle}">${ticket.status}</span>
                </div>
                <p class="text-xs text-slate-500 font-medium leading-relaxed">${ticket.desc}</p>
                <div class="text-[10px] font-medium text-slate-400 pt-2 border-t border-slate-100/80 flex items-center">
                    <i class="fa-regular fa-clock mr-1.5 text-slate-300"></i> ${ticket.date}
                </div>
            </div>`;
    });
}

// ================= ZONE INTERACTIVE : DIRECTEUR ADMIN =================
function renderDirecteurTickets() {
    const activeContainer = document.getElementById('directeur-active-tickets');
    const archivedContainer = document.getElementById('directeur-archived-tickets');
    if (!activeContainer || !archivedContainer) return;
    
    activeContainer.innerHTML = '';
    archivedContainer.innerHTML = '';
    
    document.getElementById('stat-total').innerText = globalTickets.length;
    document.getElementById('stat-pending').innerText = globalTickets.filter(t => t.status === "En attente").length;
    document.getElementById('stat-progress').innerText = globalTickets.filter(t => t.status === "En cours de traitement").length;

    globalTickets.forEach(ticket => {
        if(ticket.status !== "Résolu") {
            let badgeStyle = ticket.status === "En cours de traitement" ? "bg-blue-600 text-white" : "bg-red-500 text-white";
            let cardBorder = ticket.status === "En cours de traitement" ? "border-l-8 border-l-blue-600 border-2 border-slate-900" : "border-slate-900";
            activeContainer.innerHTML += `
                <div class="bg-white p-4 rounded-2xl ${cardBorder} shadow-sm flex flex-col justify-between h-full fade-in">
                    <div class="space-y-3">
                        <div class="flex justify-between items-center">
                            <span class="text-[11px] font-black text-slate-500"><i class="fa-solid fa-user-circle mr-1"></i> ${ticket.sender}</span>
                            <span class="px-2.5 py-0.5 text-[9px] font-black rounded-full border border-slate-900 ${badgeStyle}">${ticket.status.toUpperCase()}</span>
                        </div>
                        <div>
                            <h4 class="font-black text-sm text-slate-900">${ticket.material}</h4>
                            <p class="text-xs text-slate-700 font-medium mt-1">${ticket.desc}</p>
                        </div>
                    </div>
                    <div class="space-y-2 pt-3">
                        <div class="text-[9px] font-bold text-slate-400 pb-2 border-b border-slate-100"><i class="fa-regular fa-clock mr-1"></i> ${ticket.date}</div>
                        <div class="grid grid-cols-2 gap-2 text-[11px] font-black uppercase tracking-wider">
                            <button onclick="updateStatus('${ticket.id}', 'En cours de traitement')" class="bg-blue-50 hover:bg-blue-100 text-blue-700 border border-blue-300 py-2 rounded-xl transition text-[10px]">⌛ En cours de traitement</button>
                            <button onclick="updateStatus('${ticket.id}', 'Résolu')" class="bg-emerald-50 hover:bg-emerald-100 text-emerald-700 border border-emerald-300 py-2 rounded-xl transition">✅ Résolu</button>
                        </div>
                    </div>
                </div>`;
        } else {
            archivedContainer.innerHTML += `
                <div class="bg-white p-4 rounded-2xl border-2 border-slate-200 opacity-75 flex flex-col justify-between h-full fade-in">
                    <div class="space-y-3">
                        <div class="flex justify-between items-center">
                            <span class="text-[11px] font-bold text-slate-400"><i class="fa-solid fa-user-circle mr-1"></i> ${ticket.sender}</span>
                            <span class="px-2.5 py-0.5 text-[9px] font-black rounded-full bg-emerald-600 text-white border border-slate-900">RÉSOLU</span>
                        </div>
                        <div>
                            <h4 class="font-black text-sm text-slate-900">${ticket.material}</h4>
                            <p class="text-xs text-slate-600 font-medium mt-1">${ticket.desc}</p>
                        </div>
                    </div>
                    <div class="space-y-2 pt-3">
                        <div class="text-[9px] font-bold text-slate-400 pb-1.5 border-b border-slate-100"><i class="fa-regular fa-clock mr-1"></i> ${ticket.date}</div>
                        <div class="text-center text-[10px] text-emerald-700 font-black bg-emerald-50 py-1.5 rounded-xl border border-emerald-200">DOSSIER CLOS</div>
                    </div>
                </div>`;
        }
    });
}

// METTRE À ZONE LE STATUT SUR LE CLOUD
function updateStatus(ticketId, newStatus) {
    db.collection("tickets").doc(ticketId).update({
        status: newStatus
    }).then(() => {
        showToast("Statut mis à jour !");
    }).catch(err => {
        console.error("Erreur de mise à jour :", err);
    });
}

document.addEventListener("DOMContentLoaded", initApp);