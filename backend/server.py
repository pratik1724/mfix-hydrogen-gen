from fastapi import FastAPI, APIRouter, HTTPException
from dotenv import load_dotenv
from starlette.middleware.cors import CORSMiddleware
from motor.motor_asyncio import AsyncIOMotorClient
import os
import logging
from pathlib import Path
from pydantic import BaseModel, Field, ConfigDict
from typing import List, Optional, Dict, Any
import uuid
from datetime import datetime, timezone
from mfix_simulation import MFIXSMRSimulation


ROOT_DIR = Path(__file__).parent
load_dotenv(ROOT_DIR / '.env')

# MongoDB connection
mongo_url = os.environ['MONGO_URL']
client = AsyncIOMotorClient(mongo_url)
db = client[os.environ['DB_NAME']]

# Create the main app without a prefix
app = FastAPI(title="MFIX Hydrogen Generation API")

# Create a router with the /api prefix
api_router = APIRouter(prefix="/api")

# Initialize MFIX simulation handler
mfix_sim = MFIXSMRSimulation()


# Define Models
class SimulationParameters(BaseModel):
    """Input parameters for MFIX SMR simulation"""
    temperature: float = Field(default=1073.15, description="Reactor temperature (K)", ge=700, le=1400)
    pressure: float = Field(default=2500000, description="Reactor pressure (Pa)", ge=101325, le=5000000)
    methane_flow_rate: float = Field(default=0.1, description="Methane inlet flow rate (kg/s)", ge=0.001, le=10)
    steam_flow_rate: float = Field(default=0.25, description="Steam inlet flow rate (kg/s)", ge=0.001, le=50)
    reactor_length: float = Field(default=5.0, description="Reactor length (m)", ge=1.0, le=20.0)
    reactor_diameter: float = Field(default=0.5, description="Reactor diameter (m)", ge=0.1, le=2.0)
    catalyst_porosity: float = Field(default=0.4, description="Catalyst bed porosity", ge=0.2, le=0.6)
    catalyst_particle_size: float = Field(default=0.003, description="Catalyst particle diameter (m)", ge=0.001, le=0.01)
    pre_exponential_factor: float = Field(default=4.225e15, description="Pre-exponential factor (1/s)", ge=1e10, le=1e20)
    activation_energy: float = Field(default=240100, description="Activation energy (J/mol)", ge=100000, le=400000)
    use_mfix: bool = Field(default=False, description="Use actual MFIX simulation (True) or fast analytical model (False)")


class SimulationResult(BaseModel):
    """Complete simulation result"""
    model_config = ConfigDict(extra="ignore")
    
    id: str = Field(default_factory=lambda: str(uuid.uuid4()))
    status: str
    case_id: str
    simulation_mode: Optional[str] = "Analytical"
    input_parameters: Dict[str, Any]
    hydrogen_production: Dict[str, float]
    conversion_efficiency: Dict[str, float]
    product_composition: Dict[str, float]
    temperature_profile: Dict[str, Any]
    pressure_profile: Dict[str, Any]
    performance_metrics: Dict[str, Any]
    timestamp: str
    simulation_time: Optional[float] = None


class SimulationResultSummary(BaseModel):
    """Summary of simulation result for listing"""
    model_config = ConfigDict(extra="ignore")
    
    id: str
    case_id: str
    temperature: float
    pressure: float
    h2_production_rate: float
    methane_conversion: float
    timestamp: str


# Routes
@api_router.get("/")
async def root():
    return {"message": "MFIX Hydrogen Generation API", "version": "1.0.0"}


@api_router.post("/simulate", response_model=SimulationResult)
async def run_simulation(params: SimulationParameters):
    """
    Run MFIX SMR simulation with given parameters
    """
    try:
        import time
        start_time = time.time()
        
        # Create simulation case
        case_id, case_dir = mfix_sim.create_simulation_case(params.model_dump())
        
        # Run simulation with user's choice
        results = mfix_sim.run_simulation(case_dir, use_mfix=params.use_mfix)
        
        # Calculate simulation time
        sim_time = time.time() - start_time
        results['simulation_time'] = round(sim_time, 2)
        
        # Create result object
        result_obj = SimulationResult(**results)
        
        # Store in database
        doc = result_obj.model_dump()
        await db.simulations.insert_one(doc)
        
        return result_obj
        
    except Exception as e:
        logger.error(f"Simulation error: {str(e)}")
        raise HTTPException(status_code=500, detail=f"Simulation failed: {str(e)}")


@api_router.get("/simulations", response_model=List[SimulationResultSummary])
async def get_simulations(limit: int = 50):
    """
    Get list of all simulation results
    """
    simulations = await db.simulations.find({}, {"_id": 0}).sort("timestamp", -1).to_list(limit)
    
    # Create summaries
    summaries = []
    for sim in simulations:
        summary = SimulationResultSummary(
            id=sim['id'],
            case_id=sim['case_id'],
            temperature=sim['input_parameters']['temperature'],
            pressure=sim['input_parameters']['pressure'],
            h2_production_rate=sim['hydrogen_production']['rate_kg_per_hr'],
            methane_conversion=sim['conversion_efficiency']['methane_conversion'],
            timestamp=sim['timestamp']
        )
        summaries.append(summary)
    
    return summaries


@api_router.get("/simulations/{simulation_id}", response_model=SimulationResult)
async def get_simulation(simulation_id: str):
    """
    Get detailed results for a specific simulation
    """
    simulation = await db.simulations.find_one({"id": simulation_id}, {"_id": 0})
    
    if not simulation:
        raise HTTPException(status_code=404, detail="Simulation not found")
    
    return SimulationResult(**simulation)


@api_router.delete("/simulations/{simulation_id}")
async def delete_simulation(simulation_id: str):
    """
    Delete a simulation result
    """
    result = await db.simulations.delete_one({"id": simulation_id})
    
    if result.deleted_count == 0:
        raise HTTPException(status_code=404, detail="Simulation not found")
    
    return {"message": "Simulation deleted successfully"}


@api_router.get("/parameters/defaults")
async def get_default_parameters():
    """
    Get default simulation parameters with descriptions
    """
    return {
        "temperature": {"value": 1073.15, "unit": "K", "range": [700, 1400], "description": "Reactor temperature"},
        "pressure": {"value": 2500000, "unit": "Pa", "range": [101325, 5000000], "description": "Reactor pressure"},
        "methane_flow_rate": {"value": 0.1, "unit": "kg/s", "range": [0.001, 10], "description": "Methane inlet flow"},
        "steam_flow_rate": {"value": 0.25, "unit": "kg/s", "range": [0.001, 50], "description": "Steam inlet flow"},
        "reactor_length": {"value": 5.0, "unit": "m", "range": [1.0, 20.0], "description": "Reactor length"},
        "reactor_diameter": {"value": 0.5, "unit": "m", "range": [0.1, 2.0], "description": "Reactor diameter"},
        "catalyst_porosity": {"value": 0.4, "unit": "-", "range": [0.2, 0.6], "description": "Catalyst bed porosity"},
        "catalyst_particle_size": {"value": 0.003, "unit": "m", "range": [0.001, 0.01], "description": "Catalyst particle size"},
        "pre_exponential_factor": {"value": 4.225e15, "unit": "1/s", "range": [1e10, 1e20], "description": "Arrhenius pre-exponential factor"},
        "activation_energy": {"value": 240100, "unit": "J/mol", "range": [100000, 400000], "description": "Reaction activation energy"}
    }


# Include the router in the main app
app.include_router(api_router)

app.add_middleware(
    CORSMiddleware,
    allow_credentials=True,
    allow_origins=os.environ.get('CORS_ORIGINS', '*').split(','),
    allow_methods=["*"],
    allow_headers=["*"],
)

# Configure logging
logging.basicConfig(
    level=logging.INFO,
    format='%(asctime)s - %(name)s - %(levelname)s - %(message)s'
)
logger = logging.getLogger(__name__)

@app.on_event("shutdown")
async def shutdown_db_client():
    client.close()
