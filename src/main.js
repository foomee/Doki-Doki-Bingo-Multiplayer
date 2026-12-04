// Firestoreを読み込む
import { db } from "./firebase.js";

// Firestoreの機能を読み込む
import {
    collection,
    addDoc,
    doc,
    getDoc,
    onSnapshot,
    updateDoc,
    setDoc
} from "firebase/firestore";

// アニメーション用の数字
const numbers = [];

for (let i = 1; i <= 75; i++) {
    numbers.push(i);
}

// HTML要素を取得
const createRoomButton = document.getElementById("create-room-button");
const roomIdElement = document.getElementById("room-id");
const joinRoomIdInput = document.getElementById("join-room-id");
const joinRoomButton = document.getElementById("join-room-button");
const joinRoomMessage = document.getElementById("join-room-message");
const drawButton = document.getElementById("draw-button");
const drawResult = document.getElementById("result");
const playerCard = document.querySelector(".player-card");
const generateButton = document.getElementById("generate-button");
const openCreateModalButton = document.getElementById("open-create-modal");
const createModal = document.getElementById("create-modal");
const openJoinModalButton = document.getElementById("open-join-modal");
const joinModal = document.getElementById("join-modal");
const hostNameInput = document.getElementById("host-name");
const playerNameInput = document.getElementById("player-name");
const playerList = document.getElementById("player-list");
const history = document.querySelector(".history");
const bingoCountElement = document.getElementById("bingo-count");

// ビンゴ表を生成する
const bingoTable = document.querySelector(".bingo-table");

for (let number = 1; number <= 75; number += 1) {

    // 数字のマスを作成
    const cell = document.createElement("div");

    // 数字を表示
    cell.textContent = number;

    // 数字をdata属性に保存
    cell.dataset.number = number;

    // ビンゴ表に追加
    bingoTable.appendChild(cell);
}

// ビンゴ表を更新
function updateBingoTable(drawnNumbers) {

    drawnNumbers.forEach(function(number) {

        // 抽選された数字のセルを取得
        const drawnCell = bingoTable.querySelector(
            `[data-number="${number}"]`
        );

        // 抽選済みクラスを追加
        if (drawnCell) {
            drawnCell.classList.add("drawn");
        }

    });

}

// プレイヤーカードを更新
function updatePlayerCard(number) {

    // 抽選された数字と同じマスを取得
    const playerCell = playerCard.querySelector(
        `[data-number="${number}"]`
    );

    if (playerCell) {
        playerCell.classList.add("drawn");

        // マスの行と列を取得
        const row = Number(playerCell.dataset.row);
        const col = Number(playerCell.dataset.col);

        // マーク状態を更新
        marked[row][col] = true;

        const bingoCount = checkBingo();
        bingoCountElement.textContent = bingoCount;
    }
}

// ビンゴ判定
function checkBingo() {

    // ビンゴライン数
    let bingoCount = 0;

    // 横列のビンゴ判定
    for (let row = 0; row < 5; row++) {

        let isBingo = true;

        for (let col = 0; col < 5; col++) {

            if (marked[row][col] === false) {
                isBingo = false;
                break;
            }

        }

        if (isBingo) {
            bingoCount++;
        }

    }

    // 縦列のビンゴ判定
    for (let col = 0; col < 5; col++) {

        let isBingo = true;

        for (let row = 0; row < 5; row++) {

            if (marked[row][col] === false) {
                isBingo = false;
                break;
            }

        }

        if (isBingo) {
            bingoCount++;
        }

    }

    // 左上から右下への斜めビンゴ判定
    let isBingo = true;

    for (let i = 0; i < 5; i++) {

        if (marked[i][i] === false) {
            isBingo = false;
            break;
        }

    }

    if (isBingo) {
        bingoCount++;
    }

    // 右上から左下への斜めビンゴ判定
    isBingo = true;

    for (let i = 0; i < 5; i++) {

        if (marked[i][4 - i] === false) {
            isBingo = false;
            break;
        }

    }

    if (isBingo) {
        bingoCount++;
    }

    return bingoCount;

}

// プレイヤーカードのマーク状態
let marked = [
    [false, false, false, false, false],
    [false, false, false, false, false],
    [false, false, true, false, false],
    [false, false, false, false, false],
    [false, false, false, false, false]
];

// 抽選履歴を更新
function updateHistory(drawnNumbers) {

    // 履歴をいったん空にする
    history.innerHTML = "";

    // 抽選済み数字を表示
    drawnNumbers.forEach(function(number) {

        const historyItem = document.createElement("div");

        historyItem.textContent = number;
        historyItem.dataset.number = number;

        history.appendChild(historyItem);

    });

}

// 自分がホストかどうか
let isHost = false;

// プレイヤーIDを取得
let playerId = localStorage.getItem("player-id");

// IDが存在しない場合は新しく発行
if (playerId === null) {
    playerId = crypto.randomUUID();

    // ブラウザに保存
    localStorage.setItem("player-id", playerId);
}

console.log("プレイヤーID:", playerId);

// 現在参加しているルームID
let currentRoomId = null;


// ルームに関するモーダルを開く処理
openCreateModalButton.addEventListener("click", function() {
    createModal.style.display = "flex";
});

openJoinModalButton.addEventListener("click", function() {
    joinModal.style.display = "flex";
});

// 閉じるボタンをすべて取得
const closeModalButtons = document.querySelectorAll(".close-modal");

// それぞれのボタンにクリックイベントを登録
closeModalButtons.forEach(function(button) {
    button.addEventListener("click", function() {

        // クリックされたボタンが属するモーダルを取得
        const modal = button.closest(".modal");

        // モーダルを非表示にする
        modal.style.display = "none";

    });
});


// ルーム情報をリアルタイム監視
function listenRoom(roomId) {

    // 監視するルームを指定
    const roomRef = doc(db, "rooms", roomId);

    // 前回の抽選済み数字を保存
    let previousDrawnNumbers = null;

    // ルーム情報を監視
    onSnapshot(roomRef, function(snapshot) {

        // ルームが存在するか確認
        if (!snapshot.exists()) {
            return;
        }

        // ルーム情報を取得
        const roomData = snapshot.data();

        // 抽選済みの数字を取得
        const drawnNumbers = roomData.drawnNumbers;

        // 初回読み込み
        if (previousDrawnNumbers === null) {

            if (drawnNumbers.length === 0) {
                drawResult.textContent = "?";
            } else {
                const latestNumber = drawnNumbers[drawnNumbers.length - 1];
                drawResult.textContent = `抽選結果：${latestNumber}`;
            }

        } else {

            // 新しい数字が追加されたか確認
            if (drawnNumbers.length > previousDrawnNumbers.length) {

                const latestNumber = drawnNumbers[drawnNumbers.length - 1];

                // 抽選アニメーション
                drawAnimation(latestNumber, drawnNumbers);

            }

        }

        // 今回の抽選済み数字を保存
        previousDrawnNumbers = [...drawnNumbers];

        console.log("抽選済みの数字:", drawnNumbers);

    });
}


// プレイヤー一覧をリアルタイム監視
function listenPlayers(roomId) {

    // プレイヤー一覧の場所を指定
    const playersRef = collection(db, "rooms", roomId, "players");

    // プレイヤー情報を監視
    onSnapshot(playersRef, function(snapshot) {

        // 一覧をいったん空にする
        playerList.innerHTML = "";

        // プレイヤーを1人ずつ表示
        snapshot.forEach(function(playerDoc) {

            const playerData = playerDoc.data();

            // プレイヤー名を表示する要素を作成
            const playerElement = document.createElement("p");

            playerElement.textContent = playerData.name;

            // ホストの場合は表示を追加
            if (playerData.isHost) {
                playerElement.textContent += "（ホスト）";
            }

            playerList.appendChild(playerElement);

        });

    });

}

// ルーム作成ボタンをクリックしたときの処理
createRoomButton.addEventListener("click", async function() {

    // ホスト名を取得
    const hostName = hostNameInput.value.trim();

    if (hostName === "") {
        alert("プレイヤー名を入力してください。");
        return;
    }

    try {

        // ルームを作成
        const roomRef = await addDoc(collection(db, "rooms"), {
            status: "waiting",
            drawnNumbers: [],
            createdAt: new Date()
        });

        // ルームIDを取得
        const roomId = roomRef.id;

        currentRoomId = roomId;

        // ホストのプレイヤーIDを使ってドキュメントを指定
        const playerRef = doc(db, "rooms", roomId, "players", playerId);

        // ホスト情報を登録
        await setDoc(playerRef, {
            name: hostName,
            bingoCount: 0,
            isHost: true
        });

        isHost = true;

        // ルームにホストIDを保存
        await updateDoc(roomRef, {
            hostId: playerId
        });

        // ルームIDを表示
        roomIdElement.textContent = `ルームID：${roomId}`;

        // ゲーム画面を表示
        document.getElementById("game-area").style.display = "block";

        console.log("ルーム作成成功！");
        console.log("ルームID:", roomId);
        console.log("ホスト情報:", {
            playerId: playerId,
            name: hostName
        });

        listenPlayers(roomId);

        listenRoom(roomId);

    } catch (error) {
        console.error("ルーム作成エラー:", error);
    }

});

// ルーム参加ボタンをクリックしたときの処理
joinRoomButton.addEventListener("click", async function() {

    // ルームIDとプレイヤー名を取得
    const roomId = joinRoomIdInput.value.trim();
    const playerName = playerNameInput.value.trim();

    currentRoomId = roomId;

    if (!roomId) {
        joinRoomMessage.textContent = "ルームIDを入力してください。";
        return;
    }

    if (playerName === "") {
        joinRoomMessage.textContent = "プレイヤー名を入力してください。";
        return;
    }

    try {

        // ルームを取得
        const roomRef = doc(db, "rooms", roomId);
        const roomSnap = await getDoc(roomRef);

        // ルームが存在しない場合
        if (!roomSnap.exists()) {
            joinRoomMessage.textContent = "ルームが見つかりませんでした。";
            return;
        }

        // プレイヤーIDを使ってドキュメントを指定
        const playerRef = doc(db, "rooms", roomId, "players", playerId);

        // すでに登録されているか確認
        const playerSnap = await getDoc(playerRef);

        if (!playerSnap.exists()) {

            // 登録されていなければ追加
            await setDoc(playerRef, {
                name: playerName,
                bingoCount: 0,
                isHost: false
            });

        }

        isHost = false;

        joinRoomMessage.textContent = "ルームに参加しました！";

        // ゲーム画面を表示
        document.getElementById("game-area").style.display = "block";

        console.log("参加成功！");
        console.log("プレイヤー情報:", {
            playerId: playerId,
            name: playerName
        });

        listenPlayers(roomId);

        listenRoom(roomId);

        // ルーム情報をリアルタイム監視
        onSnapshot(roomRef, function(roomSnap) {
            if (roomSnap.exists()) {
                const updatedRoomData = roomSnap.data();
                console.log("ルーム情報の更新:", updatedRoomData);
            }
        });

    } catch (error) {
        console.error("ルーム参加エラー:", error);
        joinRoomMessage.textContent = "エラーが発生しました。";
    }

});


// 抽選演出
async function drawAnimation(randomNumber, drawnNumbers) {

    // result-popをリセット
    drawResult.classList.remove("result-pop");

    // 抽選中のクラスを追加
    drawResult.classList.add("drawing");

    // ランダムな数字を表示
    const timerId = setInterval(function() {

        const randomIndex = Math.floor(Math.random() * numbers.length);
        const animationNumber = numbers[randomIndex];

        drawResult.textContent = animationNumber;

    }, 25);

    // 774ミリ秒待機
    await new Promise(resolve => setTimeout(resolve, 774));

    // 抽選確定音
    const drawnSound = new Audio("sounds/drawn.mp3");
    drawnSound.play();

    // アニメーション終了
    drawResult.classList.remove("drawing");

    clearInterval(timerId);

    // 抽選結果を確定
    drawResult.textContent = `${randomNumber}`;

    // 弾むアニメーション
    drawResult.classList.add("result-pop");

    // ビンゴ表を更新
    updateBingoTable([randomNumber]);

    // 抽選履歴を更新
    updateHistory(drawnNumbers);

    // プレイヤーカードを更新
    updatePlayerCard(randomNumber);

}


// 抽選ボタンをクリックしたときの処理
drawButton.addEventListener("click", async function() {

    // ルームIDを取得
    const roomId = currentRoomId;

    if (roomId === "") {
        drawResult.textContent = "ルームに参加してください。";
        return;
    }

    try {

        // ルーム情報を取得
        const roomRef = doc(db, "rooms", roomId);
        const roomSnap = await getDoc(roomRef);

        if (!roomSnap.exists()) {
            drawResult.textContent = "ルームが見つかりません。";
            return;
        }

        // 抽選済みの数字を取得
        const roomData = roomSnap.data();
        const drawnNumbers = roomData.drawnNumbers;

        // 未抽選の数字を作成
        const remainingNumbers = [];

        for (let i = 1; i <= 75; i++) {
            if (!drawnNumbers.includes(i)) {
                remainingNumbers.push(i);
            }
        }

        // 全ての数字を抽選済みの場合
        if (remainingNumbers.length === 0) {
            drawResult.textContent = "すべての数字を抽選しました！";
            return;
        }

        // 未抽選の数字からランダムに選択
        const randomIndex = Math.floor(Math.random() * remainingNumbers.length);
        const selectedNumber = remainingNumbers[randomIndex];

        // 抽選結果を追加
        const newDrawnNumbers = [...drawnNumbers, selectedNumber];

        // Firestoreを更新
        await updateDoc(roomRef, {
            drawnNumbers: newDrawnNumbers
        });

        console.log("抽選結果:", selectedNumber);

    } catch (error) {
        console.error("抽選エラー:", error);
    }

});

// 指定した範囲からランダムに数字を選ぶ関数
function getRandomNumbers(min, max, count) {

    const numbers = [];

    // 指定された範囲の数字を配列に入れる
    for (let number = min; number <= max; number += 1) {
        numbers.push(number);
    }

    const selectedNumbers = [];

    // 指定された個数だけランダムに選ぶ。通常は5
    for (let i = 0; i < count; i += 1) {

        const randomIndex = Math.floor(Math.random() * numbers.length);

        selectedNumbers.push(numbers[randomIndex]);

        numbers.splice(randomIndex, 1);
    }

    return selectedNumbers;
}

// カード生成ボタンの処理
generateButton.addEventListener("click", function() {

    // それぞれの列の数字をそれぞれの範囲内でランダムに取得する
    const b = getRandomNumbers(1, 15, 5);
    const i = getRandomNumbers(16, 30, 5);
    const n = getRandomNumbers(31, 45, 4);
    const g = getRandomNumbers(46, 60, 5);
    const o = getRandomNumbers(61, 75, 5);

    const columns = [b, i, n, g, o];

    // カードを初期化
    playerCard.innerHTML = "";

    // マーク状態を初期化
    marked = [
        [false, false, false, false, false],
        [false, false, false, false, false],
        [false, false, true, false, false],
        [false, false, false, false, false],
        [false, false, false, false, false]
    ];

    // 5行×5列のマスを生成
    for (let row = 0; row < 5; row++) {

        for (let col = 0; col < 5; col++) {

            const cell = document.createElement("div");

            // ビンゴ判定用
            cell.dataset.row = row;
            cell.dataset.col = col;

            // 中央はFREE
            if (row === 2 && col === 2) {

                cell.textContent = "FREE";
                cell.classList.add("free");

            } else {

                // N列の中央より下は1つずらす
                if (col === 2 && row > 2) {
                    cell.textContent = columns[col][row - 1];

                } else {
                    cell.textContent = columns[col][row];
                }

                // 数字をdata属性に保存
                cell.dataset.number = cell.textContent;

            }

            // カードにマスを追加
            playerCard.appendChild(cell);
        }
    }

    // ホストの場合だけ抽選ボタンを有効化
    if (isHost) {
        drawButton.disabled = false;
    }

});