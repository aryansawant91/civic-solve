from fastapi import FastAPI, File, UploadFile, HTTPException
from fastapi.middleware.cors import CORSMiddleware
from fastapi.responses import JSONResponse
from PIL import Image
import io
import os

app = FastAPI(title="CivicSolve AI Service")

app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_methods=["*"],
    allow_headers=["*"],
)

# Load YOLOv8 model on startup
model = None

@app.on_event("startup")
async def load_model():
    global model
    try:
        from ultralytics import YOLO
        model_path = os.path.join(os.path.dirname(__file__), "models", "Yolov8-fintuned-on-potholes.pt")
        if os.path.exists(model_path):
            model = YOLO(model_path)
            print(f"✅ Pothole model loaded: {model_path}")
        else:
            print(f"⚠️ Model not found at {model_path}")
    except Exception as e:
        print(f"❌ Failed to load model: {e}")


@app.get("/")
def root():
    return {"status": "CivicSolve AI Service running", "model_loaded": model is not None}


@app.get("/health")
def health():
    return {"status": "ok", "model_loaded": model is not None}


@app.post("/ai/analyze-image/")
async def analyze_image(file: UploadFile = File(...)):
    """
    Analyze uploaded image for:
    1. Road/pavement detection (is this a valid civic issue photo?)
    2. Pothole detection (if category is pothole)
    3. Severity estimation
    """
    # Validate file type
    if not file.content_type.startswith("image/"):
        raise HTTPException(status_code=400, detail="File must be an image")

    try:
        # Read image
        contents = await file.read()
        image = Image.open(io.BytesIO(contents)).convert("RGB")

        result = {
            "valid_image":      True,
            "has_road":         False,
            "has_pothole":      False,
            "pothole_count":    0,
            "confidence":       0.0,
            "severity":         "unknown",
            "severity_score":   0.0,
            "category":         "other",
            "rejection_reason": None,
            "message":          "",
            "detections":       []
        }

        if model is None:
            result["message"] = "AI model not loaded — basic validation only"
            result["valid_image"] = True
            result["has_road"] = True
            return JSONResponse(result)

        # Run YOLO inference
        results = model(image, conf=0.25, verbose=False)

        detections  = []
        pothole_boxes = []

        for r in results:
            for box in r.boxes:
                cls_id     = int(box.cls[0])
                conf       = float(box.conf[0])
                class_name = model.names.get(cls_id, f"class_{cls_id}").lower()
                xyxy       = box.xyxy[0].tolist()

                detections.append({
                    "class":      class_name,
                    "confidence": round(conf, 3),
                    "bbox":       [round(x, 1) for x in xyxy]
                })

                if any(k in class_name for k in ["pothole", "hole", "crack", "damage"]):
                    pothole_boxes.append({ "conf": conf, "bbox": xyxy })
                    result["has_pothole"] = True
                    result["category"]    = "pothole"

                if any(k in class_name for k in ["road", "asphalt", "pavement", "street", "pothole"]):
                    result["has_road"] = True

        result["detections"]    = detections
        result["pothole_count"] = len(pothole_boxes)

        # Determine if valid civic image
        # If model detects potholes → road is implied
        if result["has_pothole"]:
            result["has_road"] = True

        # Calculate confidence
        if pothole_boxes:
            result["confidence"] = round(
                sum(b["conf"] for b in pothole_boxes) / len(pothole_boxes), 3
            )

        # Severity scoring
        if pothole_boxes:
            avg_conf  = result["confidence"]
            count     = len(pothole_boxes)

            # Estimate area of largest pothole relative to image
            img_area = image.width * image.height
            max_area = 0
            for b in pothole_boxes:
                bw = b["bbox"][2] - b["bbox"][0]
                bh = b["bbox"][3] - b["bbox"][1]
                max_area = max(max_area, (bw * bh) / img_area)

            severity_score = (avg_conf * 0.4) + (min(count, 5) / 5 * 0.3) + (min(max_area, 0.3) / 0.3 * 0.3)
            result["severity_score"] = round(severity_score, 3)

            if severity_score >= 0.7:
                result["severity"] = "critical"
            elif severity_score >= 0.5:
                result["severity"] = "high"
            elif severity_score >= 0.3:
                result["severity"] = "medium"
            else:
                result["severity"] = "low"
        else:
            result["severity_score"] = 0.0
            result["severity"]       = "unknown"

        # Validate image
        if not result["has_road"] and not result["has_pothole"] and len(detections) == 0:
            result["valid_image"]      = False
            result["rejection_reason"] = "no_road_detected"
            result["message"]          = "No road or civic issue detected. Please upload a photo of the actual problem area."
        else:
            if result["has_pothole"]:
                count = result["pothole_count"]
                sev   = result["severity"]
                result["message"] = f"Detected {count} pothole{'s' if count > 1 else ''} with {sev} severity."
            else:
                result["message"] = "Image accepted. Manual category verification recommended."

        return JSONResponse(result)

    except Exception as e:
        raise HTTPException(status_code=500, detail=f"Analysis failed: {str(e)}")


@app.post("/ai/validate-road-image/")
async def validate_road_image(file: UploadFile = File(...)):
    """
    Quick validation — is this a road/outdoor civic issue photo?
    Returns valid: true/false with reason
    """
    if not file.content_type.startswith("image/"):
        return JSONResponse({
            "valid": False,
            "reason": "File is not an image"
        })

    try:
        contents = await file.read()
        image    = Image.open(io.BytesIO(contents)).convert("RGB")

        # Basic checks
        width, height = image.size

        # Too small
        if width < 100 or height < 100:
            return JSONResponse({
                "valid": False,
                "reason": "Image is too small. Please take a clearer photo."
            })

        # Check if image is mostly one color (blank/screenshot)
        import numpy as np
        img_array  = np.array(image)
        std_dev    = img_array.std()
        if std_dev < 10:
            return JSONResponse({
                "valid": False,
                "reason": "Image appears to be blank or a screenshot. Please take an actual photo."
            })

        if model is not None:
            results    = model(image, conf=0.2, verbose=False)
            detections = []
            for r in results:
                for box in r.boxes:
                    cls_id     = int(box.cls[0])
                    class_name = model.names.get(cls_id, "").lower()
                    detections.append(class_name)

            has_civic = any(
                k in d for d in detections
                for k in ["pothole", "road", "crack", "damage", "hole", "pavement"]
            )

            if detections and not has_civic:
                return JSONResponse({
                    "valid":  False,
                    "reason": "This doesn't look like a road or civic issue photo. Please upload a relevant image."
                })

        return JSONResponse({
            "valid":   True,
            "reason":  "Image validated successfully",
            "width":   width,
            "height":  height
        })

    except Exception as e:
        # If validation fails, allow image (don't block submission)
        return JSONResponse({ "valid": True, "reason": "Validation skipped" })