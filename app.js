const getData = key => JSON.parse(localStorage.getItem(key) || "[]");
const saveData = (key, value) => localStorage.setItem(key, JSON.stringify(value));
const currentUser = () => JSON.parse(localStorage.getItem("pcUser") || "null");

function message(id, text, error=false){
    const el=document.getElementById(id);
    if(el){el.textContent=text;el.className=error?"notice error":"notice";}
}

function registerUser(event){
    event.preventDefault();
    const name=document.getElementById("name").value.trim();
    const email=document.getElementById("email").value.trim().toLowerCase();
    const password=document.getElementById("password").value;
    const role=document.querySelector('input[name="role"]:checked').value;
    const users=getData("pcUsers");
    if(users.some(u=>u.email===email)){
        message("feedback","This email is already registered.",true);return;
    }
    users.push({id:Date.now(),name,email,password,role});
    saveData("pcUsers",users);
    message("feedback","Account created! Taking you to sign in.");
    setTimeout(()=>location.href="login.html",800);
}

function loginUser(event){
    event.preventDefault();
    const email=document.getElementById("email").value.trim().toLowerCase();
    const password=document.getElementById("password").value;
    if(email==="admin@powercircle.sl" && password==="Admin123"){
        localStorage.setItem("pcUser",JSON.stringify({name:"Administrator",email,role:"admin"}));
        location.href="admin.html";return;
    }
    const user=getData("pcUsers").find(u=>u.email===email&&u.password===password);
    if(!user){message("feedback","Incorrect email or password.",true);return;}
    localStorage.setItem("pcUser",JSON.stringify(user));
    location.href=user.role==="provider"?"provider.html":"user.html";
}

function requireRole(role){
    const user=currentUser();
    if(!user || user.role!==role){location.href="login.html";return null;}
    document.querySelectorAll("[data-user-name]").forEach(el=>el.textContent=user.name);
    return user;
}

function logout(){
    localStorage.removeItem("pcUser");
    location.href="login.html";
}

function addEnergy(event){
    event.preventDefault();
    const user=requireRole("provider");
    if(!user)return;
    const listings=getData("pcListings");
    listings.push({
        id:Date.now(),provider:user.name,email:user.email,
        location:document.getElementById("location").value,
        energy:document.getElementById("energy").value,
        price:document.getElementById("price").value,
        available:document.getElementById("availability").value
    });
    saveData("pcListings",listings);
    document.getElementById("energyForm").reset();
    message("feedback","Your energy listing has been published!");
    renderProvider();
}

function bookEnergy(id){
    const user=requireRole("user");
    if(!user)return;
    const bookings=getData("pcBookings");
    if(bookings.some(b=>b.listingId===id&&b.email===user.email)){
        alert("You have already booked this listing.");return;
    }
    const listing=getData("pcListings").find(x=>x.id===id);
    if(!listing)return;
    bookings.push({id:Date.now(),listingId:id,provider:listing.provider,email:user.email,customer:user.name,location:listing.location,energy:listing.energy,price:listing.price,status:"Pending"});
    saveData("pcBookings",bookings);
    renderUser();
    alert("Booking request submitted successfully!");
}

function renderUser(){
    const user=requireRole("user");if(!user)return;
    const listings=getData("pcListings");
    const bookings=getData("pcBookings").filter(b=>b.email===user.email);
    document.getElementById("availableCount").textContent=listings.length;
    document.getElementById("bookingCount").textContent=bookings.length;
    document.getElementById("listingArea").innerHTML=listings.length?listings.map(x=>`
    <div class="listing"><h3>⚡ ${x.energy} available</h3>
    <p>Provider: ${x.provider}<br>Location: ${x.location}<br>Availability: ${x.available}</p>
    <div class="listing-bottom"><span class="price">Le ${Number(x.price).toLocaleString()}</span>
    <button class="small-btn" onclick="bookEnergy(${x.id})">Book now</button></div></div>`).join(""):'<div class="empty">No energy listings yet. Check again later.</div>';
    document.getElementById("myBookings").innerHTML=bookings.length?bookings.map(b=>`
    <div class="listing"><h3>${b.energy} – ${b.provider}</h3><p>${b.location}</p><span class="status">${b.status}</span></div>`).join(""):'<div class="empty">You have not made any bookings.</div>';
}

function renderProvider(){
    const user=requireRole("provider");if(!user)return;
    const listings=getData("pcListings").filter(x=>x.email===user.email);
    const bookings=getData("pcBookings").filter(b=>b.provider===user.name);
    document.getElementById("providerCount").textContent=listings.length;
    document.getElementById("providerBookings").textContent=bookings.length;
    document.getElementById("providerListings").innerHTML=listings.length?listings.map(x=>`
    <div class="listing"><h3>⚡ ${x.energy}</h3><p>${x.location}<br>Available: ${x.available}</p><div class="listing-bottom"><span class="price">Le ${Number(x.price).toLocaleString()}</span><button class="small-btn danger" onclick="deleteListing(${x.id})">Remove</button></div></div>`).join(""):'<div class="empty">You have not listed any energy yet.</div>';
    document.getElementById("providerBookingList").innerHTML=bookings.length?bookings.map(b=>`
    <div class="listing"><h3>${b.customer} requested energy</h3><p>${b.energy} · ${b.location}</p><span class="status">${b.status}</span>
    <div class="listing-bottom"><button class="small-btn" onclick="updateBooking(${b.id},'Accepted')">Accept</button><button class="small-btn danger" onclick="updateBooking(${b.id},'Declined')">Decline</button></div></div>`).join(""):'<div class="empty">No booking requests yet.</div>';
}

function deleteListing(id){
    saveData("pcListings",getData("pcListings").filter(x=>x.id!==id));
    renderProvider();
}

function updateBooking(id,status){
    const bookings=getData("pcBookings");
    const booking=bookings.find(b=>b.id===id);
    if(booking)booking.status=status;
    saveData("pcBookings",bookings);
    renderProvider();
}

function renderAdmin(){
    const user=requireRole("admin");if(!user)return;
    const users=getData("pcUsers"),listings=getData("pcListings"),bookings=getData("pcBookings");
    document.getElementById("totalUsers").textContent=users.length;
    document.getElementById("totalListings").textContent=listings.length;
    document.getElementById("totalBookings").textContent=bookings.length;
    document.getElementById("adminUsers").innerHTML=users.length?users.map(u=>`<tr><td>${u.name}</td><td>${u.email}</td><td>${u.role}</td></tr>`).join(""):'<tr><td colspan="3">No registered users yet.</td></tr>';
    document.getElementById("adminListings").innerHTML=listings.length?listings.map(x=>`<tr><td>${x.provider}</td><td>${x.location}</td><td>${x.energy}</td><td>Le ${x.price}</td></tr>`).join(""):'<tr><td colspan="4">No energy listings yet.</td></tr>';
    document.getElementById("adminBookings").innerHTML=bookings.length?bookings.map(b=>`<tr><td>${b.customer}</td><td>${b.provider}</td><td>${b.energy}</td><td>${b.status}</td></tr>`).join(""):'<tr><td colspan="4">No bookings yet.</td></tr>';
}