const url = "http://lmpss3.dev.spsejecna.net/procedure2.php";

function make_base_auth(user, password) {
    return "Basic " + btoa(user + ":" + password);
}

const username = "coffe";
const password = "kafe";
const AUTH_HEADER = make_base_auth(username, password);

let vybranyUzivatelId = "";

async function nacteniLidi(apiUrl){
    const odpoved = await fetch(`${apiUrl}?cmd=getPeopleList`, {
        method: "GET",
        credentials: "include",
        headers: {
            "Authorization": AUTH_HEADER
        }
    });

    if(!odpoved.ok){
        throw new Error(`getPeopleList HTTP ${odpoved.status}`);
    }

    return await odpoved.json();
}

async function nactiTyp(apiUrl){
    const odpoved = await fetch(`${apiUrl}?cmd=getTypesList`,{
        method: "GET",
        credentials: "include",
        headers: {
            "Authorization": AUTH_HEADER
        }
    });

    if(!odpoved.ok){
        throw new Error(`getTypesList HTTP ${odpoved.status}`);
    }

    return await odpoved.json();
}

function buttonSendSet(){
    const tlacitko = document.getElementById("sendBtn");
    if (!tlacitko) return;
    tlacitko.disabled = !vybranyUzivatelId;
}

function vypisLidi(lidiObj){
    const place = document.getElementById("lidi");
    place.innerHTML="";

    const select = document.createElement("select");
    select.id = "vyberUzivatele";
    select.className = "vyber";

    const prazdna = document.createElement("option");
    prazdna.value = "";
    prazdna.textContent = "vyber uživatele";
    select.appendChild(prazdna);

    const lidi = Object.values(lidiObj);

    lidi.forEach(clovek => {
        const opt = document.createElement("option");
        opt.value = String(clovek.ID);
        opt.textContent = `${clovek.name}`;
        select.appendChild(opt);
    });

    const posledniUzivatel = nacteniUzivatele();

    if(posledniUzivatel){
        select.value = posledniUzivatel;
        vybranyUzivatelId = posledniUzivatel;
    }

    select.addEventListener("change", () =>{
        vybranyUzivatelId = select.value;

        if(vybranyUzivatelId){
            ulozeniUzivatele(vybranyUzivatelId);
        }
        buttonSendSet();
    });

    place.appendChild(select);
    buttonSendSet();
}

function vypisTypu(typObj){
    const place = document.getElementById("napoje");
    place.innerHTML = "";

    const typy = Object.values(typObj);

    typy.forEach(typ => {
        const nazev = typ.typ;

        const minus = document.createElement("button");
        minus.type = "button";
        minus.textContent = "-";

        const plus = document.createElement("button");
        plus.type = "button";
        plus.textContent = "+";

        const hodnota = document.createElement("input");
        hodnota.type = "number";
        hodnota.min = "0";
        hodnota.max = "10";
        hodnota.value= "0";
        hodnota.setAttribute("inputmode", "numeric");

        hodnota.dataset.typ = nazev;

        minus.addEventListener("click", () =>{
            const aktualni = parseInt(hodnota.value || "0", 10) || 0;
            hodnota.value = String(Math.max(0, aktualni-1));
        });

        plus.addEventListener("click", () =>{
            const aktualni = parseInt(hodnota.value || "0", 10) || 0;
            hodnota.value = String(Math.min(10, aktualni + 1));
        });

        hodnota.addEventListener("input", () => {
            const n = parseInt(hodnota.value || "0", 10);
            hodnota.value = String(Number.isNaN(n) ? 0 : Math.max(0, Math.min(10, n)));
        });
        
        const pocitadlo = document.createElement("div");
        pocitadlo.className = "pocitadlo";
        pocitadlo.appendChild(minus);
        pocitadlo.appendChild(hodnota);
        pocitadlo.appendChild(plus);

        const radek = document.createElement("div");
        radek.className = "radekNapoje";

        const nazevDiv = document.createElement("div");
        nazevDiv.className = "nazevNapoje";
        nazevDiv.textContent = nazev;

        radek.appendChild(nazevDiv);
        radek.appendChild(pocitadlo);

        place.appendChild(radek);
    });
}

function dataProOdeslani(){
    const inputy = document.querySelectorAll("#napoje input");

    const drinks = [];

    inputy.forEach(input => {
        drinks.push({
            type: input.dataset.typ,
            value: parseInt(input.value || "0", 10) || 0
        });
    });

    return {
        user: vybranyUzivatelId,
        drinks: drinks
    };
}

async function odesilani(apiUrl, data){
    const odp = await fetch(`${apiUrl}?cmd=saveDrinks`, {
        method: "POST",
        credentials: "include",
        headers: {
            "Content-Type": "application/json",
            "Authorization": AUTH_HEADER
        },
        body: JSON.stringify(data)
    });

    if(!odp.ok){
        throw new Error(`saveDrinks HTTP ${odp.status}`);
    }

    return await odp.json();
}

async function odeslatButton() {
    if(!vybranyUzivatelId){
        return;
    }

    try{
        const data = dataProOdeslani();

        console.log("Data:", data);

        const vysledek = await odesilani(url, data);

        console.log("Odpověď serveru:", vysledek);
        
        document.querySelectorAll("#napoje input").forEach(input=>{
            input.value = 0;
        });
    } catch (chyba) {
        console.error(chyba);
    }
}

function cookieNastaveni(jmeno, hodnota, pocetDni){
    const datum = new Date();
    datum.setTime(datum.getTime() + (pocetDni * 24 * 60 * 60 * 1000));

    const expires = "expires=" + datum.toUTCString();
    document.cookie = jmeno + "=" + hodnota + ";" + expires + ";path=/";
}

function nahraniCookie(jmeno){
    const hledane = jmeno + "=";
    const cookies = document.cookie.split(";");

    for(let i = 0;i< cookies.length; i++){
        let c = cookies[i].trim();

        if(c.indexOf(hledane) === 0){
            return c.substring(hledane.length, c.length);
        }
    }

    return "";
}

function ulozeniUzivatele(userId) {
    cookieNastaveni("posledniUzivatel", userId, 30);
    localStorage.setItem("posledniUzivatel", userId);
    sessionStorage.setItem("posledniUzivatel",userId);
}

function nacteniUzivatele(){
    return sessionStorage.getItem("posledniUzivatel") ||
            localStorage.getItem("posledniUzivatel") ||
            nahraniCookie("posledniUzivatel");
}

window.addEventListener("DOMContentLoaded", async () => {
    const stav = document.getElementById("stav");

    try{
        stav.textContent = "Načítám uživatele…";
        const [lidi, typy] = await Promise.all([
            nacteniLidi(url),
            nactiTyp(url),
        ]);

        vypisLidi(lidi);
        vypisTypu(typy);

        const tlacitko = document.getElementById("sendBtn");
        tlacitko.addEventListener("click", odeslatButton);

        stav.textContent = "Vyber uživatele ze seznamu.";
    }catch(chyba){
        console.error(chyba);
        stav.textContent = "Chyba při načítání";
    }
});