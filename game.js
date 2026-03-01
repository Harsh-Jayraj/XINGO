// Game configuration
const API_BASE = "https://api.dictionaryapi.dev/api/v2/entries/en/";

const starterWords = {
    3: ["CAT","DOG","BAT","SUN","RUN","EAT","TEA","SKY","FOX","BOX","JAR","LIP","MAP","NET","OWL","PEN","RAT","SEA","TOY","VAN","WAX","YAK","ZOO","HAT","CUP","KEY","BEE","ANT","CAR","DAD","MOM","FUN","GAP","HEN","ICE","JIG","KID","LOG","MUG","NUT","OIL","PIG","QUO","RED","SAD","TAP","URN","VET","WAX","YAM","ZIP"],
    4: ["FISH","BIRD","LION","TIGER","BEAR","GAME","PLAY","CODE","DATA","HEAL","READ","BOOK","FOOD","COOK","TIME","WORK","LOOK","MOON","STAR","ROAD","FIRE","SNOW","WIND","TREE","ROCK","SHIP","BALL","JUMP","SWIM","DANCE","CHAT","SHOP","BIKE","FARM","CAST","WAVE","FALL","RING","KING","NOTE","CAMP","FORK","GIFT","HILL","JAIL","KITE","LAMP","MINE","NODE","OPEN","PARK","QUIZ"],
    5: ["APPLE","WORLD","CLOUD","MUSIC","PIZZA","WATER","HOUSE","PLANT","BREAD","FRUIT","HAPPY","SMILE","BEACH","SPACE","LIGHT","DREAM","HEART","STORM","RIVER","MONEY","SUGAR","TRAIN","PLANE","BRAVE","CLEAN","DANCE","GHOST","HONEY","JOKER","KNIFE","LASER","MAGIC","NURSE","OCEAN","PARTY","QUEEN","ROBOT","SNAKE","TABLE","UNITY","VIRUS","WHALE","YOUTH","ZEBRA"]
};

// Game state
let gameActive = false;
let wordsState = [];
let selectedLetter = null;
let selectedElement = null;
let startTime, timerInterval;

// Game object exposed to window
const game = {
    startGame,
    rollLetters,
    selectLetter,
    fillSlot
};

// Make game globally accessible
window.game = game;

function startGame() {
    if (!document.getElementById('teamName').value.trim()) {
        alert("Enter a team name!"); 
        return;
    }
    gameActive = true;
    document.getElementById('btnStart').disabled = true;
    document.getElementById('teamName').disabled = true;
    document.getElementById('btnRoll').disabled = false;
    
    buildBoard();
    rollLetters();
    startTime = Date.now();
    timerInterval = setInterval(() => {
        const d = Math.floor((Date.now() - startTime)/1000);
        document.getElementById('timer').innerText = 
            `${Math.floor(d/60).toString().padStart(2,'0')}:${(d%60).toString().padStart(2,'0')}`;
    }, 1000);
}

function buildBoard() {
    const board = document.getElementById('gameBoard');
    board.innerHTML = '';
    wordsState = [];

    const createRow = (len, count) => {
        const row = document.createElement('div');
        row.className = 'word-row';
        
        for(let i=0; i<count; i++) {
            const pool = starterWords[len];
            const baseWord = pool[Math.floor(Math.random() * pool.length)];
            
            let displayArr = baseWord.split('');
            let indices = Array.from({length: len}, (_, k) => k).sort(() => Math.random() - 0.5);
            let hideCount = len === 5 ? (Math.random() > 0.5 ? 2 : 3) : Math.ceil(len/2);
            
            for(let h=0; h<hideCount; h++) displayArr[indices[h]] = null;

            const id = `w-${len}-${i}`;
            const wObj = {
                id: id,
                current: [...displayArr],
                isComplete: false,
                isValidating: false
            };
            wordsState.push(wObj);

            const card = document.createElement('div');
            card.className = 'word-card';
            card.id = id;

            const letterRow = document.createElement('div');
            letterRow.className = 'letter-row';

            displayArr.forEach((char, idx) => {
                const slot = document.createElement('div');
                if(char) {
                    slot.className = 'slot';
                    slot.textContent = char;
                } else {
                    slot.className = 'slot empty';
                    slot.onclick = () => game.fillSlot(id, idx);
                }
                letterRow.appendChild(slot);
            });

            const status = document.createElement('div');
            status.className = 'status-msg';
            status.id = `status-${id}`;
            status.innerText = "...";

            card.appendChild(letterRow);
            card.appendChild(status);
            row.appendChild(card);
        }
        board.appendChild(row);
    };

    createRow(3, 9);
    createRow(4, 6);
    createRow(5, 3);
}

function rollLetters() {
    if(!gameActive) return;
    const abc = "ABCDEFGHIJKLMNOPQRSTUVWXYZ";
    const l1 = abc[Math.floor(Math.random()*26)];
    const l2 = abc[Math.floor(Math.random()*26)];
    
    const g1 = document.getElementById('gen1');
    const g2 = document.getElementById('gen2');
    
    g1.innerText = l1; 
    g2.innerText = l2;
    g1.className = g2.className = 'gen-letter'; 
    deselect();
}

function selectLetter(el) {
    if(!gameActive || el.classList.contains('used')) return;
    if(el.classList.contains('selected')) {
        deselect();
    } else {
        deselect();
        el.classList.add('selected');
        selectedLetter = el.innerText;
        selectedElement = el;
    }
}

function deselect() {
    document.querySelectorAll('.gen-letter').forEach(e => e.classList.remove('selected'));
    selectedLetter = null;
    selectedElement = null;
}

function fillSlot(wordId, index) {
    if(!selectedLetter) return;
    
    const wObj = wordsState.find(w => w.id === wordId);
    if(wObj.isComplete || wObj.isValidating) return;

    const card = document.getElementById(wordId);
    const letterRow = card.querySelector('.letter-row');
    const slot = letterRow.children[index];
    
    slot.innerText = selectedLetter;
    slot.classList.remove('empty');
    slot.classList.add('user-filled');
    card.classList.remove('invalid');
    document.getElementById(`status-${wordId}`).innerText = "checking...";

    selectedElement.classList.remove('selected');
    selectedElement.classList.add('used');
    wObj.current[index] = selectedLetter;
    
    deselect();

    if(!wObj.current.includes(null)) {
        validateWithApi(wObj);
    } else {
        slot.onclick = () => game.fillSlot(wordId, index);
        document.getElementById(`status-${wordId}`).innerText = "incomplete";
    }
}

async function validateWithApi(wordObj) {
    const word = wordObj.current.join('').toLowerCase();
    
    const card = document.getElementById(wordObj.id);
    const statusEl = document.getElementById(`status-${wordObj.id}`);
    
    wordObj.isValidating = true;
    card.classList.add('validating');
    statusEl.innerText = "Validating...";
    
    try {
        const response = await fetch(`${API_BASE}${word}`);
        
        if (response.ok) {
            const data = await response.json();
            
            if (Array.isArray(data) && data.length > 0) {
                wordObj.isComplete = true;
                card.classList.remove('validating');
                card.classList.add('valid');
                statusEl.innerText = "VALID";
                
                const letterRow = card.querySelector('.letter-row');
                Array.from(letterRow.children).forEach(s => s.onclick = null);
                
                checkWin();
            } else {
                throw new Error("No entries");
            }
        } else if (response.status === 404) {
            throw new Error("Not a word");
        } else {
            throw new Error("API Error");
        }
        
    } catch (err) {
        console.error("Validation failed:", err);
        wordObj.isValidating = false;
        card.classList.remove('validating');
        card.classList.add('invalid');
        
        if (err.message === "Not a word") {
            statusEl.innerText = "NOT A WORD";
        } else if (err.message === "Failed to fetch") {
            statusEl.innerText = "NETWORK ERROR";
        } else {
            statusEl.innerText = "INVALID";
        }
    }
}

function checkWin() {
    if(wordsState.every(w => w.isComplete)) {
        gameActive = false;
        clearInterval(timerInterval);
        const time = document.getElementById('timer').innerText;
        const team = document.getElementById('teamName').value;
        document.getElementById('overlay-msg').innerHTML = `Team: ${team}<br>Time: ${time}`;
        document.getElementById('overlay').style.display = 'flex';
    }
}
