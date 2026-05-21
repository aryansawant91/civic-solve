from pydantic import BaseModel
from typing import Optional, List

class Detection(BaseModel):
    class_name:  str
    confidence:  float
    bbox:        List[float]

class ImageAnalysisResult(BaseModel):
    valid_image:      bool
    has_road:         bool
    has_pothole:      bool
    pothole_count:    int
    confidence:       float
    severity:         str
    severity_score:   float
    category:         str
    rejection_reason: Optional[str]
    message:          str
    detections:       List[dict]