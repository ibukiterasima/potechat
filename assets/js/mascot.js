export function mascotGreeting() { return "やっほー！\nポテちゃんだよ〜！\nなにか聞きたいことある〜？"; }
export function createMascotAvatar() { const avatar = document.createElement("div"); avatar.className = "message-avatar"; const img = document.createElement("img"); img.src = "./assets/images/mascot/potechan.svg"; img.alt = "ポテちゃん"; avatar.append(img); return avatar; }
export function setMascotMood(mood = "happy") { document.documentElement.dataset.mascotMood = mood; }
