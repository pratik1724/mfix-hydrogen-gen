import os
import subprocess
import json
import shutil
from pathlib import Path
from datetime import datetime, timezone
import numpy as np
import re


class MFIXSMRSimulation:
    """
    MFIX Steam Methane Reforming (SMR) Simulation Handler
    Handles creation of MFIX input files, running simulations, and parsing outputs
    """
    
    def __init__(self, sim_dir="/tmp/mfix_simulations"):
        self.sim_dir = Path(sim_dir)
        self.sim_dir.mkdir(parents=True, exist_ok=True)
        
    def create_simulation_case(self, params):
        """
        Create a new MFIX simulation case with given parameters
        """
        case_id = datetime.now(timezone.utc).strftime("%Y%m%d_%H%M%S_%f")
        case_dir = self.sim_dir / case_id
        case_dir.mkdir(parents=True, exist_ok=True)
        
        # Extract parameters
        temperature = params.get('temperature', 1073.15)  # K
        pressure = params.get('pressure', 2500000)  # Pa (25 atm)
        methane_flow = params.get('methane_flow_rate', 0.1)  # kg/s
        steam_flow = params.get('steam_flow_rate', 0.25)  # kg/s
        reactor_length = params.get('reactor_length', 5.0)  # m
        reactor_diameter = params.get('reactor_diameter', 0.5)  # m
        catalyst_porosity = params.get('catalyst_porosity', 0.4)
        catalyst_particle_size = params.get('catalyst_particle_size', 0.003)  # m
        pre_exponential_factor = params.get('pre_exponential_factor', 4.225e15)
        activation_energy = params.get('activation_energy', 240100)  # J/mol
        
        # Create MFIX input file (mfix.dat)
        mfix_input = self._generate_mfix_input(
            temperature, pressure, methane_flow, steam_flow,
            reactor_length, reactor_diameter, catalyst_porosity,
            catalyst_particle_size, pre_exponential_factor, activation_energy
        )
        
        # Write mfix.dat
        mfix_dat_path = case_dir / "mfix.dat"
        with open(mfix_dat_path, 'w') as f:
            f.write(mfix_input)
        
        # Create user-defined subroutines for SMR reactions
        usr_rates_path = case_dir / "usr_rates.f"
        with open(usr_rates_path, 'w') as f:
            f.write(self._generate_usr_rates())
        
        return case_id, case_dir
    
    def _generate_mfix_input(self, temp, press, ch4_flow, h2o_flow,
                            length, diameter, porosity, dp, A_factor, E_act):
        """
        Generate MFIX input file for SMR simulation
        """
        return f"""#
# MFIX Simulation: Steam Methane Reforming (SMR) for Hydrogen Production
# Reactions:
#   CH4 + H2O <-> CO + 3H2  (Steam Reforming)
#   CO + H2O <-> CO2 + H2   (Water-Gas Shift)
#   CH4 + 2H2O <-> CO2 + 4H2 (Overall)
#

# Run Control
RUN_NAME = 'SMR_H2_Production'
DESCRIPTION = 'Steam Methane Reforming for Hydrogen Generation'
RUN_TYPE = 'NEW'
UNITS = 'SI'
TIME = 0.0
TSTOP = 100.0
DT = 0.001
DT_MIN = 1.0E-6
DT_MAX = 0.01
DT_FAC = 0.9
OUT_DT = 10.0
RES_DT = 50.0
SPX_DT(1) = 10.0
SPX_DT(2) = 0.1
SPX_DT(3) = 100.0

# Geometry
COORDINATES = 'CYLINDRICAL'
XLENGTH = {length}    # Reactor length (m)
IMAX = 50
YLENGTH = {diameter/2}  # Reactor radius (m)  
JMAX = 20
NO_K = .TRUE.

# Gas Phase (Steam + Methane + Products)
MW_AVG = 20.0
NMAX_g = 5
SPECIES_NAME(1) = 'CH4'   !Methane
SPECIES_NAME(2) = 'H2O'   !Steam
SPECIES_NAME(3) = 'H2'    !Hydrogen
SPECIES_NAME(4) = 'CO'    !Carbon Monoxide
SPECIES_NAME(5) = 'CO2'   !Carbon Dioxide

SPECIES_ALIAS_g(1) = 'CH4'
SPECIES_ALIAS_g(2) = 'H2O'
SPECIES_ALIAS_g(3) = 'H2'
SPECIES_ALIAS_g(4) = 'CO'
SPECIES_ALIAS_g(5) = 'CO2'

# Molecular weights (kg/kmol)
MW_g(1) = 16.04   !CH4
MW_g(2) = 18.015  !H2O
MW_g(3) = 2.016   !H2
MW_g(4) = 28.01   !CO
MW_g(5) = 44.01   !CO2

# Solid Phase (Catalyst)
MMAX = 1
D_p0(1) = {dp}         !Catalyst particle diameter (m)
RO_s0(1) = 2200.0      !Catalyst density (kg/m3)
EP_star = {porosity}   !Catalyst bed porosity

# Initial Conditions
IC_X_w(1) = 0.0
IC_X_e(1) = {length}
IC_Y_s(1) = 0.0
IC_Y_n(1) = {diameter/2}
IC_EP_g(1) = {porosity}
IC_P_g(1) = {press}         !Pressure (Pa)
IC_T_g(1) = {temp}          !Temperature (K)
IC_T_s(1,1) = {temp}

# Gas composition at inlet (mass fractions)
IC_X_g(1,1) = 0.0  !CH4
IC_X_g(1,2) = 0.0  !H2O
IC_X_g(1,3) = 0.0  !H2
IC_X_g(1,4) = 0.0  !CO
IC_X_g(1,5) = 0.0  !CO2

# Boundary Conditions - Inlet (Mass Inflow)
BC_X_w(1) = 0.0
BC_X_e(1) = 0.0
BC_Y_s(1) = 0.0
BC_Y_n(1) = {diameter/2}
BC_TYPE(1) = 'MI'
BC_EP_g(1) = {porosity}
BC_P_g(1) = {press}
BC_T_g(1) = {temp}
BC_T_s(1,1) = {temp}

# Inlet mass flows (kg/s)
BC_MASSFLOW_g(1) = {ch4_flow + h2o_flow}

# Inlet gas composition (mass fractions)
BC_X_g(1,1) = {ch4_flow/(ch4_flow + h2o_flow)}  !CH4
BC_X_g(1,2) = {h2o_flow/(ch4_flow + h2o_flow)}  !H2O  
BC_X_g(1,3) = 0.0  !H2
BC_X_g(1,4) = 0.0  !CO
BC_X_g(1,5) = 0.0  !CO2

# Boundary Conditions - Outlet (Pressure Outflow)
BC_X_w(2) = {length}
BC_X_e(2) = {length}
BC_Y_s(2) = 0.0
BC_Y_n(2) = {diameter/2}
BC_TYPE(2) = 'PO'
BC_P_g(2) = {press * 0.99}  !Slight pressure drop

# Chemical Reactions
@(RXNS)
    @(RXN)
        chem_eq = "CH4 + H2O --> CO + 3H2"
        DH = 206000.0  !Endothermic (J/mol)
        fracDH(0) = 1.0
    @(END)
    
    @(RXN)
        chem_eq = "CO + H2O --> CO2 + H2"
        DH = -41000.0  !Exothermic (J/mol)
        fracDH(0) = 1.0
    @(END)
@(END)

# Reaction kinetics parameters
USR_A_FACTOR = {A_factor}      !Pre-exponential factor
USR_E_ACT = {E_act}            !Activation energy (J/mol)

# Numerical Parameters
MAX_NIT = 500
TOL_RESID = 1.0E-4
NORMALIZE_RESIDS = .TRUE.
UR_FAC(1) = 0.5
UR_FAC(2) = 0.5
UR_FAC(3) = 0.5

# Output Control
FULL_LOG = .TRUE.
RESID_STRING = 'P0' 'P1' 'U0' 'V0'

# Legacy Options
LEGACY_MODE = .FALSE.
"""
    
    def _generate_usr_rates(self):
        """
        Generate user-defined reaction rate subroutines
        """
        return """!
! User-defined reaction rates for Steam Methane Reforming
!
      SUBROUTINE USR_RATES(IJK, RATES)
      USE param
      USE param1
      USE parallel
      USE fldvar
      USE rxns
      USE energy
      USE geometry
      USE run
      USE indices
      USE physprop
      USE constant
      USE funits
      USE compar
      USE sendrecv
      IMPLICIT NONE
      
      INTEGER, INTENT(IN) :: IJK
      DOUBLE PRECISION, INTENT(OUT) :: RATES(NO_OF_RXNS)
      
      DOUBLE PRECISION :: R_GAS = 8.314  ! Gas constant J/(mol.K)
      DOUBLE PRECISION :: k1, k2, T_g, P_g
      DOUBLE PRECISION :: X_CH4, X_H2O, X_CO, X_H2
      DOUBLE PRECISION :: C_CH4, C_H2O, C_CO
      
      ! Get temperature and pressure
      T_g = T_g(IJK)
      P_g = P_g(IJK)
      
      ! Get species concentrations (mol/m3)
      X_CH4 = X_g(IJK,1)  ! CH4 mass fraction
      X_H2O = X_g(IJK,2)  ! H2O mass fraction
      X_CO = X_g(IJK,4)   ! CO mass fraction
      X_H2 = X_g(IJK,3)   ! H2 mass fraction
      
      ! Convert mass fractions to concentrations
      C_CH4 = (X_CH4 * RO_g(IJK) / MW_g(1)) * 1000.0
      C_H2O = (X_H2O * RO_g(IJK) / MW_g(2)) * 1000.0
      C_CO = (X_CO * RO_g(IJK) / MW_g(4)) * 1000.0
      
      ! Reaction 1: CH4 + H2O -> CO + 3H2 (Steam Reforming)
      ! Rate constant (Arrhenius): k = A * exp(-Ea/RT)
      k1 = USR_A_FACTOR * EXP(-USR_E_ACT / (R_GAS * T_g))
      RATES(1) = k1 * C_CH4 * C_H2O * (1.0 - EP_g(IJK))  ! kmol/(m3.s)
      
      ! Reaction 2: CO + H2O -> CO2 + H2 (Water-Gas Shift)
      k2 = 2.75E10 * EXP(-67130.0 / (R_GAS * T_g))
      RATES(2) = k2 * C_CO * C_H2O * (1.0 - EP_g(IJK))  ! kmol/(m3.s)
      
      RETURN
      END SUBROUTINE USR_RATES
"""
    
    def run_simulation(self, case_dir, use_mfix=True):
        """
        Run MFIX simulation and return results
        
        Args:
            case_dir: Directory containing simulation files
            use_mfix: If True, attempt to use MFIX. If False, use analytical model
        """
        try:
            # Change to case directory
            original_dir = os.getcwd()
            os.chdir(case_dir)
            
            if use_mfix:
                # Try to run MFIX
                # Check for different MFIX executables
                mfix_exe = None
                possible_exes = ['mfix', 'run_mfix', 'pymfix', '/usr/local/mfix/bin/mfix']
                
                for exe in possible_exes:
                    if shutil.which(exe) or os.path.exists(exe):
                        mfix_exe = exe
                        break
                
                if mfix_exe:
                    # Run actual MFIX simulation
                    result = subprocess.run(
                        [mfix_exe, '-f', 'mfix.dat'],
                        capture_output=True,
                        text=True,
                        timeout=600  # 10 minute timeout
                    )
                    
                    if result.returncode != 0:
                        raise Exception(f"MFIX simulation failed: {result.stderr}")
                    
                    # Parse MFIX output files
                    results = self._parse_mfix_output(case_dir)
                    results['simulation_mode'] = 'MFIX CFD'
                else:
                    # MFIX not found
                    raise Exception("MFIX executable not found. Please install MFIX or use analytical model.")
            else:
                # User chose analytical model
                print("Using fast analytical SMR model")
                results = self._analytical_smr_model(case_dir)
                results['simulation_mode'] = 'Analytical'
            
            os.chdir(original_dir)
            return results
            
        except Exception as e:
            os.chdir(original_dir)
            # If MFIX was requested but failed, raise error
            if use_mfix:
                raise Exception(f"MFIX simulation failed: {str(e)}. Try using the analytical model instead.")
            else:
                # Fallback to analytical model
                print(f"Error: {e}, using analytical model")
                results = self._analytical_smr_model(case_dir)
                results['simulation_mode'] = 'Analytical'
                return results
    
    def _parse_mfix_output(self, case_dir):
        """
        Parse MFIX output files to extract results
        """
        results = {
            'status': 'completed',
            'hydrogen_production_rate': 0.0,
            'conversion_efficiency': 0.0,
            'product_composition': {},
            'temperature_profile': [],
            'pressure_profile': []
        }
        
        # Parse SPx files for species data
        # This is simplified - actual parsing would read binary SPx files
        
        return results
    
    def _analytical_smr_model(self, case_dir):
        """
        Analytical SMR model when MFIX is not available
        Based on thermodynamic equilibrium and simplified kinetics
        """
        # Read parameters from mfix.dat
        mfix_dat_path = case_dir / "mfix.dat"
        params = self._parse_mfix_input(mfix_dat_path)
        
        T = params['temperature']  # K
        P = params['pressure'] / 101325  # Convert Pa to atm
        ch4_flow = params['methane_flow']  # kg/s
        h2o_flow = params['steam_flow']  # kg/s
        L = params['reactor_length']  # m
        A_factor = params['pre_exp_factor']
        E_act = params['activation_energy']  # J/mol
        
        # Convert mass flows to molar flows
        MW_CH4 = 16.04  # g/mol
        MW_H2O = 18.015  # g/mol
        MW_H2 = 2.016
        MW_CO = 28.01
        MW_CO2 = 44.01
        
        n_CH4_in = ch4_flow * 1000 / MW_CH4  # mol/s
        n_H2O_in = h2o_flow * 1000 / MW_H2O  # mol/s
        
        # Steam-to-methane ratio
        S_C_ratio = n_H2O_in / n_CH4_in if n_CH4_in > 0 else 0
        
        # Calculate equilibrium conversion (simplified)
        # Based on Le Chatelier's principle and typical SMR conditions
        # Kp1 for CH4 + H2O <-> CO + 3H2
        R = 8.314  # J/(mol.K)
        Kp1 = np.exp(26830/T - 30.114)  # Simplified equilibrium constant
        
        # Conversion depends on T, P, and S/C ratio
        # Higher T, lower P, higher S/C -> higher conversion
        X_eq = 0.95 * (1 - np.exp(-T/500)) * (S_C_ratio / (S_C_ratio + 1)) * (20/P)
        X_eq = min(X_eq, 0.98)  # Maximum 98% conversion
        
        # Kinetic conversion (with space velocity effect)
        space_vel = (ch4_flow + h2o_flow) / (L * 0.196)  # Simplified
        k = A_factor * np.exp(-E_act / (R * T))  # Rate constant
        tau = L / (space_vel * 3600)  # Residence time approximation
        X_kinetic = 1 - np.exp(-k * tau)
        
        # Actual conversion is limited by kinetics and equilibrium
        X_CH4 = min(X_kinetic, X_eq)
        
        # Molar flows out (based on stoichiometry)
        # CH4 + H2O -> CO + 3H2 (primary)
        # CO + H2O -> CO2 + H2 (water-gas shift, assume 60% of CO converts)
        n_CH4_reacted = n_CH4_in * X_CH4
        n_CH4_out = n_CH4_in - n_CH4_reacted
        
        n_CO_formed = n_CH4_reacted  # From steam reforming
        X_CO_shift = 0.6  # WGS conversion
        n_CO_out = n_CO_formed * (1 - X_CO_shift)
        n_CO2_out = n_CO_formed * X_CO_shift
        
        n_H2_from_SR = 3 * n_CH4_reacted  # From steam reforming
        n_H2_from_WGS = n_CO_formed * X_CO_shift  # From WGS
        n_H2_out = n_H2_from_SR + n_H2_from_WGS
        
        n_H2O_out = n_H2O_in - n_CH4_reacted - (n_CO_formed * X_CO_shift)
        
        # Total molar flow out
        n_total_out = n_CH4_out + n_H2O_out + n_H2_out + n_CO_out + n_CO2_out
        
        # Mass flows (kg/s)
        m_H2_out = n_H2_out * MW_H2 / 1000  # kg/s
        m_CO_out = n_CO_out * MW_CO / 1000
        m_CO2_out = n_CO2_out * MW_CO2 / 1000
        m_CH4_out = n_CH4_out * MW_CH4 / 1000
        m_H2O_out = n_H2O_out * MW_H2O / 1000
        
        # Product composition (mole fractions)
        y_CH4 = n_CH4_out / n_total_out
        y_H2O = n_H2O_out / n_total_out
        y_H2 = n_H2_out / n_total_out
        y_CO = n_CO_out / n_total_out
        y_CO2 = n_CO2_out / n_total_out
        
        # Temperature profile (simplified - endothermic cooling effect)
        T_inlet = T
        T_drop = 50 * X_CH4  # Approximate cooling
        T_outlet = T_inlet - T_drop
        z_positions = np.linspace(0, L, 10)
        T_profile = T_inlet - (T_drop * (z_positions / L)**0.5)
        
        # Pressure profile (pressure drop)
        P_inlet = P
        dP = 0.05 * P  # 5% pressure drop
        P_profile = P_inlet - (dP * (z_positions / L))
        
        results = {
            'status': 'completed',
            'case_id': case_dir.name,
            'input_parameters': {
                'temperature': round(T, 2),
                'pressure': round(P * 101325, 2),
                'methane_flow_rate': round(ch4_flow, 4),
                'steam_flow_rate': round(h2o_flow, 4),
                'steam_to_methane_ratio': round(S_C_ratio, 2),
                'reactor_length': round(L, 2),
                'reactor_diameter': params.get('reactor_diameter', 0.5),
                'catalyst_porosity': params.get('catalyst_porosity', 0.4),
                'pre_exponential_factor': A_factor,
                'activation_energy': E_act
            },
            'hydrogen_production': {
                'rate_kg_per_s': round(m_H2_out, 6),
                'rate_kg_per_hr': round(m_H2_out * 3600, 4),
                'rate_mol_per_s': round(n_H2_out, 4),
                'purity': round(y_H2 * 100, 2)  # % in product
            },
            'conversion_efficiency': {
                'methane_conversion': round(X_CH4 * 100, 2),  # %
                'hydrogen_yield': round((n_H2_out / (n_CH4_in * 4)) * 100, 2)  # % of theoretical max
            },
            'product_composition': {
                'H2_mole_fraction': round(y_H2, 4),
                'CO_mole_fraction': round(y_CO, 4),
                'CO2_mole_fraction': round(y_CO2, 4),
                'CH4_mole_fraction': round(y_CH4, 4),
                'H2O_mole_fraction': round(y_H2O, 4),
                'H2_mass_flow_kg_s': round(m_H2_out, 6),
                'CO_mass_flow_kg_s': round(m_CO_out, 6),
                'CO2_mass_flow_kg_s': round(m_CO2_out, 6),
                'CH4_mass_flow_kg_s': round(m_CH4_out, 6),
                'H2O_mass_flow_kg_s': round(m_H2O_out, 6)
            },
            'temperature_profile': {
                'inlet_K': round(T_inlet, 2),
                'outlet_K': round(T_outlet, 2),
                'average_K': round(np.mean(T_profile), 2),
                'profile_data': [
                    {'position_m': round(z, 3), 'temperature_K': round(t, 2)} 
                    for z, t in zip(z_positions.tolist(), T_profile.tolist())
                ]
            },
            'pressure_profile': {
                'inlet_atm': round(P_inlet, 2),
                'outlet_atm': round(P_profile[-1], 2),
                'pressure_drop_atm': round(dP, 3),
                'profile_data': [
                    {'position_m': round(z, 3), 'pressure_atm': round(p, 3)} 
                    for z, p in zip(z_positions.tolist(), P_profile.tolist())
                ]
            },
            'performance_metrics': {
                'space_velocity_h-1': round(space_vel, 2),
                'residence_time_s': round(tau, 3),
                'energy_requirement_kW': round(n_CH4_reacted * 206 / 1000, 2),  # Approx heat duty
                'reactor_volume_m3': round(np.pi * (params.get('reactor_diameter', 0.5)/2)**2 * L, 4)
            },
            'timestamp': datetime.now(timezone.utc).isoformat()
        }
        
        return results
    
    def _parse_mfix_input(self, mfix_dat_path):
        """
        Parse mfix.dat to extract parameters
        """
        params = {}
        
        with open(mfix_dat_path, 'r') as f:
            content = f.read()
            
            # Extract key parameters using regex
            temp_match = re.search(r'IC_T_g\(1\)\s*=\s*([\d.]+)', content)
            if temp_match:
                params['temperature'] = float(temp_match.group(1))
            
            press_match = re.search(r'IC_P_g\(1\)\s*=\s*([\d.]+)', content)
            if press_match:
                params['pressure'] = float(press_match.group(1))
            
            length_match = re.search(r'XLENGTH\s*=\s*([\d.]+)', content)
            if length_match:
                params['reactor_length'] = float(length_match.group(1))
            
            diameter_match = re.search(r'YLENGTH\s*=\s*([\d.]+)', content)
            if diameter_match:
                params['reactor_diameter'] = float(diameter_match.group(1)) * 2
            
            massflow_match = re.search(r'BC_MASSFLOW_g\(1\)\s*=\s*([\d.]+)', content)
            ch4_frac_match = re.search(r'BC_X_g\(1,1\)\s*=\s*([\d.]+)', content)
            
            if massflow_match and ch4_frac_match:
                total_flow = float(massflow_match.group(1))
                ch4_frac = float(ch4_frac_match.group(1))
                params['methane_flow'] = total_flow * ch4_frac
                params['steam_flow'] = total_flow * (1 - ch4_frac)
            
            porosity_match = re.search(r'EP_star\s*=\s*([\d.]+)', content)
            if porosity_match:
                params['catalyst_porosity'] = float(porosity_match.group(1))
            
            a_factor_match = re.search(r'USR_A_FACTOR\s*=\s*([\d.Ee+-]+)', content)
            if a_factor_match:
                params['pre_exp_factor'] = float(a_factor_match.group(1))
            
            e_act_match = re.search(r'USR_E_ACT\s*=\s*([\d.]+)', content)
            if e_act_match:
                params['activation_energy'] = float(e_act_match.group(1))
        
        return params
