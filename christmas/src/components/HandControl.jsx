import React, { useEffect, useRef, useState } from "react";
import Webcam from "react-webcam";
import { FilesetResolver, GestureRecognizer } from "@mediapipe/tasks-vision";

const HandControl = ({ onHandChange }) => {
  const webcamRef = useRef(null);
  const [gestureRecognizer, setGestureRecognizer] = useState(null);
  const [isLoading, setIsLoading] = useState(true);
  const requestRef = useRef(null);

  // 1. Khởi tạo MediaPipe Gesture Recognizer
  useEffect(() => {
    const loadGestureRecognizer = async () => {
      try {
        const vision = await FilesetResolver.forVisionTasks(
          "https://cdn.jsdelivr.net/npm/@mediapipe/tasks-vision@latest/wasm"
        );

        const recognizer = await GestureRecognizer.createFromOptions(vision, {
          baseOptions: {
            modelAssetPath:
              "https://storage.googleapis.com/mediapipe-models/gesture_recognizer/gesture_recognizer/float16/1/gesture_recognizer.task",
            delegate: "GPU", // Dùng GPU cho mượt
          },
          runningMode: "VIDEO",
          numHands: 1, // Chỉ tracking 1 tay
        });

        setGestureRecognizer(recognizer);
        setIsLoading(false);
      } catch (error) {
        console.error("Lỗi khởi tạo MediaPipe:", error);
      }
    };

    loadGestureRecognizer();
  }, []);

  // 2. Hàm xử lý logic chính (chạy liên tục theo frame video)
  const predictWebcam = () => {
    if (
      gestureRecognizer &&
      webcamRef.current &&
      webcamRef.current.video &&
      webcamRef.current.video.readyState === 4
    ) {
      const video = webcamRef.current.video;
      const nowInMs = Date.now();

      // Gọi MediaPipe nhận diện
      const results = gestureRecognizer.recognizeForVideo(video, nowInMs);

      // --- LOGIC: Nhận diện Nắm / Mở ---
      if (results.gestures.length > 0) {
        const category = results.gestures[0][0].categoryName;
        const score = results.gestures[0][0].score;

        // Chỉ chấp nhận nếu độ tin cậy > 0.5 để tránh nhảy lung tung
        if (score > 0.5) {
          if (category === "Open_Palm") {
            // Mở tay: Phân tán các hạt
            onHandChange(true); 
          } else if (category === "Closed_Fist") {
            // Nắm tay: Thu lại thành cây thông
            onHandChange(false); 
          }
        }
      }
    }

    // Lặp lại hàm này ở frame tiếp theo
    requestRef.current = requestAnimationFrame(predictWebcam);
  };

  // 3. Kích hoạt loop
  useEffect(() => {
    if (gestureRecognizer) {
      requestRef.current = requestAnimationFrame(predictWebcam);
    }
    return () => {
      if (requestRef.current) cancelAnimationFrame(requestRef.current);
    };
  }, [gestureRecognizer]);

  return (
    <div className="hand-control-wrapper">
      <div style={{ position: "fixed", bottom: 20, right: 20, zIndex: 100 }}>
        <div style={{ 
          position: "relative", 
          borderRadius: "12px", 
          overflow: "hidden",
          boxShadow: "0 4px 15px rgba(0,0,0,0.5)",
          border: "2px solid rgba(255, 255, 255, 0.2)"
        }}>
          <Webcam
            ref={webcamRef}
            style={{ 
              width: "160px", 
              height: "120px", 
              objectFit: "cover",
              display: "block",
              transform: "scaleX(-1)" // Lật ngược gương để thao tác tự nhiên
            }}
            mirrored={false} // Tắt mirror của lib để dùng css transform
          />
          
          {/* Lớp phủ trạng thái */}
          <div style={{
            position: "absolute",
            bottom: 0,
            left: 0,
            width: "100%",
            background: "rgba(0,0,0,0.6)",
            color: "white",
            fontSize: "10px",
            textAlign: "center",
            padding: "4px 0",
            fontFamily: "monospace"
          }}>
            {isLoading ? "Đang tải AI..." : "Mở tay: Phân tán | Nắm tay: Cây thông"}
          </div>
        </div>
      </div>
    </div>
  );
};

export default HandControl;
