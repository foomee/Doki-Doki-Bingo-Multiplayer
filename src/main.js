import { db } from "./firebase.js";
import { collection, addDoc } from "firebase/firestore";

// テストデータをFirestoreに追加
async function testFirebase() {
    try {
        const docRef = await addDoc(collection(db, "test"), {
            message: "Hello Firebase!",
            createdAt: new Date()
        });

        console.log("データの追加に成功！");
        console.log("ドキュメントID:", docRef.id);

    } catch (error) {
        console.error("エラー:", error);
    }
}

testFirebase();