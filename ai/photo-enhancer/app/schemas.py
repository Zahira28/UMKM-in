from typing import Literal
from pydantic import BaseModel
Theme = Literal['white','beige','dark','pastel','sage','warm']
class Canvas(BaseModel):
    width: int
    height: int
class Product(BaseModel):
    width: int
    height: int
    rotation: float
    scale: float
    x: float
    y: float
    brightness: float
    contrast: float
    saturation: float
class Background(BaseModel):
    theme: Theme
    color: tuple[int,int,int]
    light_direction: Literal['left','right','center']
class Shadow(BaseModel):
    enabled: bool
    opacity: float
    blur: float
    offset_x: float
    offset_y: float
    scale_x: float
    scale_y: float
    color: str
class Metadata(BaseModel):
    model: str
    segmentation_time_s: float
    processing_time_s: float
class Settings(BaseModel):
    schema_version: Literal['1.0']
    canvas: Canvas
    product: Product
    background: Background
    shadow: Shadow
    metadata: Metadata
class Assets(BaseModel):
    original_url: str
    product_url: str
    mask_url: str
    preview_url: str | None = None
class ProcessResponse(BaseModel):
    success: bool = True
    job_id: str
    assets: Assets
    settings: Settings
    total_time_s: float
