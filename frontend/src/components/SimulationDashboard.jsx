import { useState, useEffect } from 'react';
import axios from 'axios';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Switch } from '@/components/ui/switch';
import { ScrollArea } from '@/components/ui/scroll-area';
import { Loader2, Flame, Activity, BarChart3, TrendingUp, Settings, Play, History, Zap, Brain } from 'lucide-react';
import { toast } from 'sonner';
import ResultsView from './ResultsView';
import SimulationHistory from './SimulationHistory';

const BACKEND_URL = process.env.REACT_APP_BACKEND_URL;
const API = `${BACKEND_URL}/api`;

const SimulationDashboard = () => {
  const [parameters, setParameters] = useState({
    temperature: 1073.15,
    pressure: 2500000,
    methane_flow_rate: 0.1,
    steam_flow_rate: 0.25,
    reactor_length: 5.0,
    reactor_diameter: 0.5,
    catalyst_porosity: 0.4,
    catalyst_particle_size: 0.003,
    pre_exponential_factor: 4.225e15,
    activation_energy: 240100,
    use_mfix: false
  });

  const [defaults, setDefaults] = useState(null);
  const [isSimulating, setIsSimulating] = useState(false);
  const [results, setResults] = useState(null);
  const [activeTab, setActiveTab] = useState('setup');

  useEffect(() => {
    fetchDefaults();
  }, []);

  const fetchDefaults = async () => {
    try {
      const response = await axios.get(`${API}/parameters/defaults`);
      setDefaults(response.data);
    } catch (error) {
      console.error('Error fetching defaults:', error);
    }
  };

  const handleInputChange = (field, value) => {
    setParameters(prev => ({
      ...prev,
      [field]: parseFloat(value) || 0
    }));
  };

  const runSimulation = async () => {
    setIsSimulating(true);
    toast.info('Starting MFIX simulation...', {
      description: 'This may take a few moments'
    });

    try {
      const response = await axios.post(`${API}/simulate`, parameters);
      setResults(response.data);
      setActiveTab('results');
      
      toast.success('Simulation completed!', {
        description: `H₂ production: ${response.data.hydrogen_production.rate_kg_per_hr.toFixed(2)} kg/hr`
      });
    } catch (error) {
      console.error('Simulation error:', error);
      toast.error('Simulation failed', {
        description: error.response?.data?.detail || error.message
      });
    } finally {
      setIsSimulating(false);
    }
  };

  const resetToDefaults = () => {
    if (defaults) {
      const defaultParams = {};
      Object.keys(defaults).forEach(key => {
        defaultParams[key] = defaults[key].value;
      });
      setParameters(defaultParams);
      toast.success('Reset to defaults');
    }
  };

  return (
    <div className="min-h-screen bg-gradient-to-br from-slate-50 via-blue-50 to-cyan-50">
      {/* Header */}
      <div className="bg-white/80 backdrop-blur-md border-b border-slate-200 sticky top-0 z-50">
        <div className="max-w-7xl mx-auto px-6 py-4">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-3">
              <div className="w-12 h-12 bg-gradient-to-br from-cyan-500 to-blue-600 rounded-xl flex items-center justify-center shadow-lg">
                <Flame className="w-6 h-6 text-white" />
              </div>
              <div>
                <h1 className="text-2xl font-bold text-slate-900" style={{ fontFamily: 'Space Grotesk, sans-serif' }} data-testid="dashboard-title">
                  MFIX Hydrogen Generator
                </h1>
                <p className="text-sm text-slate-600">Steam Methane Reforming Simulation</p>
              </div>
            </div>
            <div className="flex items-center gap-2">
              {results && (
                <div className="bg-green-50 border border-green-200 rounded-lg px-4 py-2" data-testid="h2-production-badge">
                  <div className="text-xs text-green-600 font-medium">H₂ Production</div>
                  <div className="text-lg font-bold text-green-700">
                    {results.hydrogen_production.rate_kg_per_hr.toFixed(2)} kg/hr
                  </div>
                </div>
              )}
            </div>
          </div>
        </div>
      </div>

      {/* Main Content */}
      <div className="max-w-7xl mx-auto px-6 py-8">
        <Tabs value={activeTab} onValueChange={setActiveTab} className="space-y-6">
          <TabsList className="grid w-full grid-cols-3 max-w-md mx-auto bg-white shadow-sm" data-testid="main-tabs">
            <TabsTrigger value="setup" className="flex items-center gap-2" data-testid="setup-tab">
              <Settings className="w-4 h-4" />
              Setup
            </TabsTrigger>
            <TabsTrigger value="results" disabled={!results} className="flex items-center gap-2" data-testid="results-tab">
              <BarChart3 className="w-4 h-4" />
              Results
            </TabsTrigger>
            <TabsTrigger value="history" className="flex items-center gap-2" data-testid="history-tab">
              <History className="w-4 h-4" />
              History
            </TabsTrigger>
          </TabsList>

          {/* Setup Tab */}
          <TabsContent value="setup" className="space-y-6">
            {/* Simulation Mode Toggle */}
            <Card className="shadow-xl border-0 bg-gradient-to-br from-blue-50 to-cyan-50" data-testid="simulation-mode-card">
              <CardContent className="pt-6">
                <div className="flex items-center justify-between">
                  <div className="flex items-start gap-4">
                    <div className={`w-12 h-12 rounded-xl flex items-center justify-center ${parameters.use_mfix ? 'bg-gradient-to-br from-purple-500 to-pink-600' : 'bg-gradient-to-br from-green-500 to-emerald-600'}`}>
                      {parameters.use_mfix ? <Zap className="w-6 h-6 text-white" /> : <Brain className="w-6 h-6 text-white" />}
                    </div>
                    <div className="flex-1">
                      <div className="flex items-center gap-3 mb-2">
                        <h3 className="text-lg font-semibold text-slate-900">Simulation Mode</h3>
                        <Switch
                          checked={parameters.use_mfix}
                          onCheckedChange={(checked) => setParameters(prev => ({ ...prev, use_mfix: checked }))}
                          data-testid="simulation-mode-toggle"
                        />
                      </div>
                      {parameters.use_mfix ? (
                        <div className="space-y-1">
                          <p className="text-sm font-medium text-purple-700">Full MFIX CFD Simulation</p>
                          <p className="text-xs text-slate-600">Uses actual MFIX solver for detailed computational fluid dynamics. Slower but highly accurate.</p>
                          <div className="bg-amber-50 border border-amber-200 rounded-lg px-3 py-2 mt-2">
                            <p className="text-xs text-amber-800">⚠️ Requires MFIX installation. May take several minutes to complete.</p>
                          </div>
                        </div>
                      ) : (
                        <div className="space-y-1">
                          <p className="text-sm font-medium text-green-700">Fast Analytical Model</p>
                          <p className="text-xs text-slate-600">Uses thermodynamic equilibrium and kinetic equations. Results in seconds with good accuracy.</p>
                          <div className="bg-green-50 border border-green-200 rounded-lg px-3 py-2 mt-2">
                            <p className="text-xs text-green-800">✓ Recommended for quick parametric studies and design exploration.</p>
                          </div>
                        </div>
                      )}
                    </div>
                  </div>
                </div>
              </CardContent>
            </Card>

            <Card className="shadow-xl border-0 bg-white/90 backdrop-blur" data-testid="setup-card">
              <CardHeader>
                <CardTitle className="text-xl" style={{ fontFamily: 'Space Grotesk, sans-serif' }}>Simulation Parameters</CardTitle>
                <CardDescription>Configure reactor conditions and kinetic parameters</CardDescription>
              </CardHeader>
              <CardContent>
                <ScrollArea className="h-[600px] pr-4">
                  <div className="space-y-8">
                    {/* Reactor Conditions */}
                    <div className="space-y-4">
                      <h3 className="text-lg font-semibold text-slate-900 flex items-center gap-2">
                        <Activity className="w-5 h-5 text-blue-600" />
                        Reactor Conditions
                      </h3>
                      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                        <div className="space-y-2">
                          <Label htmlFor="temperature" data-testid="temperature-label">Temperature (K)</Label>
                          <Input
                            id="temperature"
                            type="number"
                            value={parameters.temperature}
                            onChange={(e) => handleInputChange('temperature', e.target.value)}
                            className="bg-white"
                            data-testid="temperature-input"
                          />
                          {defaults && (
                            <p className="text-xs text-slate-500">
                              Range: {defaults.temperature.range[0]} - {defaults.temperature.range[1]} K
                            </p>
                          )}
                        </div>

                        <div className="space-y-2">
                          <Label htmlFor="pressure" data-testid="pressure-label">Pressure (Pa)</Label>
                          <Input
                            id="pressure"
                            type="number"
                            value={parameters.pressure}
                            onChange={(e) => handleInputChange('pressure', e.target.value)}
                            className="bg-white"
                            data-testid="pressure-input"
                          />
                          {defaults && (
                            <p className="text-xs text-slate-500">
                              Range: {defaults.pressure.range[0]} - {defaults.pressure.range[1]} Pa ({(defaults.pressure.range[0]/101325).toFixed(1)} - {(defaults.pressure.range[1]/101325).toFixed(0)} atm)
                            </p>
                          )}
                        </div>
                      </div>
                    </div>

                    {/* Flow Rates */}
                    <div className="space-y-4">
                      <h3 className="text-lg font-semibold text-slate-900 flex items-center gap-2">
                        <TrendingUp className="w-5 h-5 text-cyan-600" />
                        Flow Rates
                      </h3>
                      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                        <div className="space-y-2">
                          <Label htmlFor="methane_flow" data-testid="methane-flow-label">Methane Flow Rate (kg/s)</Label>
                          <Input
                            id="methane_flow"
                            type="number"
                            step="0.001"
                            value={parameters.methane_flow_rate}
                            onChange={(e) => handleInputChange('methane_flow_rate', e.target.value)}
                            className="bg-white"
                            data-testid="methane-flow-input"
                          />
                        </div>

                        <div className="space-y-2">
                          <Label htmlFor="steam_flow" data-testid="steam-flow-label">Steam Flow Rate (kg/s)</Label>
                          <Input
                            id="steam_flow"
                            type="number"
                            step="0.001"
                            value={parameters.steam_flow_rate}
                            onChange={(e) => handleInputChange('steam_flow_rate', e.target.value)}
                            className="bg-white"
                            data-testid="steam-flow-input"
                          />
                        </div>
                      </div>
                      <div className="bg-blue-50 border border-blue-200 rounded-lg p-3">
                        <p className="text-sm text-blue-800">
                          <strong>Steam/Methane Ratio:</strong> {((parameters.steam_flow_rate / parameters.methane_flow_rate) * (16.04/18.015)).toFixed(2)}
                        </p>
                      </div>
                    </div>

                    {/* Reactor Geometry */}
                    <div className="space-y-4">
                      <h3 className="text-lg font-semibold text-slate-900">Reactor Geometry</h3>
                      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                        <div className="space-y-2">
                          <Label htmlFor="length" data-testid="length-label">Reactor Length (m)</Label>
                          <Input
                            id="length"
                            type="number"
                            step="0.1"
                            value={parameters.reactor_length}
                            onChange={(e) => handleInputChange('reactor_length', e.target.value)}
                            className="bg-white"
                            data-testid="length-input"
                          />
                        </div>

                        <div className="space-y-2">
                          <Label htmlFor="diameter" data-testid="diameter-label">Reactor Diameter (m)</Label>
                          <Input
                            id="diameter"
                            type="number"
                            step="0.1"
                            value={parameters.reactor_diameter}
                            onChange={(e) => handleInputChange('reactor_diameter', e.target.value)}
                            className="bg-white"
                            data-testid="diameter-input"
                          />
                        </div>
                      </div>
                    </div>

                    {/* Catalyst Properties */}
                    <div className="space-y-4">
                      <h3 className="text-lg font-semibold text-slate-900">Catalyst Properties</h3>
                      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                        <div className="space-y-2">
                          <Label htmlFor="porosity" data-testid="porosity-label">Catalyst Porosity</Label>
                          <Input
                            id="porosity"
                            type="number"
                            step="0.01"
                            value={parameters.catalyst_porosity}
                            onChange={(e) => handleInputChange('catalyst_porosity', e.target.value)}
                            className="bg-white"
                            data-testid="porosity-input"
                          />
                        </div>

                        <div className="space-y-2">
                          <Label htmlFor="particle_size" data-testid="particle-size-label">Particle Size (m)</Label>
                          <Input
                            id="particle_size"
                            type="number"
                            step="0.0001"
                            value={parameters.catalyst_particle_size}
                            onChange={(e) => handleInputChange('catalyst_particle_size', e.target.value)}
                            className="bg-white"
                            data-testid="particle-size-input"
                          />
                        </div>
                      </div>
                    </div>

                    {/* Kinetic Parameters */}
                    <div className="space-y-4">
                      <h3 className="text-lg font-semibold text-slate-900">Reaction Kinetics</h3>
                      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                        <div className="space-y-2">
                          <Label htmlFor="pre_exp" data-testid="pre-exp-label">Pre-exponential Factor (1/s)</Label>
                          <Input
                            id="pre_exp"
                            type="number"
                            step="1e14"
                            value={parameters.pre_exponential_factor}
                            onChange={(e) => handleInputChange('pre_exponential_factor', e.target.value)}
                            className="bg-white"
                            data-testid="pre-exp-input"
                          />
                        </div>

                        <div className="space-y-2">
                          <Label htmlFor="activation" data-testid="activation-label">Activation Energy (J/mol)</Label>
                          <Input
                            id="activation"
                            type="number"
                            step="1000"
                            value={parameters.activation_energy}
                            onChange={(e) => handleInputChange('activation_energy', e.target.value)}
                            className="bg-white"
                            data-testid="activation-input"
                          />
                        </div>
                      </div>
                    </div>
                  </div>
                </ScrollArea>

                {/* Action Buttons */}
                <div className="flex gap-3 mt-6 pt-6 border-t">
                  <Button
                    onClick={runSimulation}
                    disabled={isSimulating}
                    className="flex-1 bg-gradient-to-r from-cyan-600 to-blue-600 hover:from-cyan-700 hover:to-blue-700 text-white font-semibold py-6 text-lg shadow-lg"
                    data-testid="run-simulation-button"
                  >
                    {isSimulating ? (
                      <>
                        <Loader2 className="w-5 h-5 mr-2 animate-spin" />
                        Running Simulation...
                      </>
                    ) : (
                      <>
                        <Play className="w-5 h-5 mr-2" />
                        Run Simulation
                      </>
                    )}
                  </Button>
                  <Button
                    onClick={resetToDefaults}
                    variant="outline"
                    className="px-8 py-6"
                    disabled={isSimulating}
                    data-testid="reset-button"
                  >
                    Reset
                  </Button>
                </div>
              </CardContent>
            </Card>
          </TabsContent>

          {/* Results Tab */}
          <TabsContent value="results">
            {results && <ResultsView results={results} />}
          </TabsContent>

          {/* History Tab */}
          <TabsContent value="history">
            <SimulationHistory onLoadSimulation={(sim) => {
              setResults(sim);
              setActiveTab('results');
            }} />
          </TabsContent>
        </Tabs>
      </div>
    </div>
  );
};

export default SimulationDashboard;
