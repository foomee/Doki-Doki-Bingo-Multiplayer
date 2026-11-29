// Firestoreを読み込む
import { db } from "./firebase.js";

// Firestoreの機能を読み込む
import {
    collection,
    addDoc,
    doc,
    getDoc,
    onSnapshot
} from "firebase/firestore";

// HTML要素を取得
const createRoomButton = document.getElementById("create-room-button");
const roomIdElement = document.getElementById("room-id");
const joinRoomIdInput = document.getElementById("join-room-id");
const joinRoomButton = document.getElementById("join-room-button");
const joinRoomMessage = document.getElementById("join-room-message");

// ルーム作成ボタンをクリックしたときの処理
createRoomButton.addEventListener("click", async function() {

    try {
        // Firestoreにルーム情報を追加
        const docRef = await addDoc(collection(db, "rooms"), {
            status: "waiting",
            drawnNumbers: [],
            createdAt: new Date()
        });

        // 作成したルームのIDを取得
        const roomId = docRef.id;

        // 画面にルームIDを表示
        roomIdElement.textContent = `ルームID：${roomId}`;

        console.log("ルーム作成成功！");
        console.log("ルームID:", roomId);

    } catch (error) {
        console.error("ルーム作成エラー:", error);
    }

});

// ルーム参加ボタンをクリックしたときの処理
joinRoomButton.addEventListener("click", async function() {

    // 入力されたルームIDを取得
    const roomId = joinRoomIdInput.value.trim();

    // 入力チェック
    if (roomId === "") {
        joinRoomMessage.textContent = "ルームIDを入力してください。";
        return;
    }

    try {
        // 取得したいルームを指定
        const roomRef = doc(db, "rooms", roomId);

        // ルーム情報の変更を監視
        onSnapshot(roomRef, function(roomSnap) {

            if (roomSnap.exists()) {

                // ルームのデータを取得
                const roomData = roomSnap.data();

                joinRoomMessage.textContent = "ルームが見つかりました！";

                console.log("ルーム情報:", roomData);

            } else {
                joinRoomMessage.textContent = "ルームが見つかりませんでした。";
            }

        });


        // ルームが存在するか確認
        if (roomSnap.exists()) {

            // ルームのデータを取得
            const roomData = roomSnap.data();

            joinRoomMessage.textContent = "ルームが見つかりました！";

            console.log("ルーム情報:", roomData);

        } else {
            joinRoomMessage.textContent = "ルームが見つかりませんでした。";
        }

    } catch (error) {
        console.error("ルーム参加エラー:", error);
        joinRoomMessage.textContent = "エラーが発生しました。";
    }

});