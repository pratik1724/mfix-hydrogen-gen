import { useState, useEffect } from 'react';
import axios from 'axios';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { ScrollArea } from '@/components/ui/scroll-area';
import { Badge } from '@/components/ui/badge';
import { Loader2, Eye, Trash2, RefreshCw } from 'lucide-react';
import { toast } from 'sonner';
import { format } from 'date-fns';

const BACKEND_URL = process.env.REACT_APP_BACKEND_URL;
const API = `${BACKEND_URL}/api`;

const SimulationHistory = ({ onLoadSimulation }) => {
  const [simulations, setSimulations] = useState([]);
  const [loading, setLoading] = useState(false);
  const [refreshing, setRefreshing] = useState(false);

  useEffect(() => {
    fetchHistory();
  }, []);

  const fetchHistory = async () => {
    setLoading(true);
    try {
      const response = await axios.get(`${API}/simulations`);
      setSimulations(response.data);
    } catch (error) {
      console.error('Error fetching history:', error);
      toast.error('Failed to load history');
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  };

  const handleRefresh = () => {
    setRefreshing(true);
    fetchHistory();
  };

  const viewSimulation = async (id) => {
    try {
      const response = await axios.get(`${API}/simulations/${id}`);
      onLoadSimulation(response.data);
      toast.success('Simulation loaded');
    } catch (error) {
      console.error('Error loading simulation:', error);
      toast.error('Failed to load simulation');
    }
  };

  const deleteSimulation = async (id) => {
    try {
      await axios.delete(`${API}/simulations/${id}`);
      setSimulations(prev => prev.filter(sim => sim.id !== id));
      toast.success('Simulation deleted');
    } catch (error) {
      console.error('Error deleting simulation:', error);
      toast.error('Failed to delete simulation');
    }
  };

  if (loading) {
    return (
      <Card className="shadow-lg" data-testid="history-loading">
        <CardContent className="flex items-center justify-center py-20">
          <Loader2 className="w-8 h-8 animate-spin text-blue-600" />
        </CardContent>
      </Card>
    );
  }

  return (
    <Card className="shadow-lg border-0 bg-white/90 backdrop-blur" data-testid="history-card">
      <CardHeader>
        <div className="flex items-center justify-between">
          <CardTitle>Simulation History</CardTitle>
          <Button
            onClick={handleRefresh}
            variant="outline"
            size="sm"
            disabled={refreshing}
            data-testid="refresh-history-button"
          >
            <RefreshCw className={`w-4 h-4 mr-2 ${refreshing ? 'animate-spin' : ''}`} />
            Refresh
          </Button>
        </div>
      </CardHeader>
      <CardContent>
        {simulations.length === 0 ? (
          <div className="text-center py-12 text-slate-500" data-testid="no-history-message">
            <p className="text-lg">No simulations yet</p>
            <p className="text-sm mt-2">Run your first simulation to see it here</p>
          </div>
        ) : (
          <ScrollArea className="h-[600px] pr-4">
            <div className="space-y-3">
              {simulations.map((sim) => (
                <div
                  key={sim.id}
                  className="bg-white border border-slate-200 rounded-lg p-4 hover:shadow-md transition-shadow"
                  data-testid={`history-item-${sim.case_id}`}
                >
                  <div className="flex items-start justify-between">
                    <div className="flex-1">
                      <div className="flex items-center gap-2 mb-2">
                        <Badge variant="outline" className="text-xs font-mono">
                          {sim.case_id}
                        </Badge>
                        <span className="text-xs text-slate-500">
                          {format(new Date(sim.timestamp), 'PPpp')}
                        </span>
                      </div>
                      <div className="grid grid-cols-2 gap-2 text-sm">
                        <div>
                          <span className="text-slate-500">Temperature:</span>{' '}
                          <span className="font-semibold text-slate-900">{sim.temperature.toFixed(0)} K</span>
                        </div>
                        <div>
                          <span className="text-slate-500">Pressure:</span>{' '}
                          <span className="font-semibold text-slate-900">{(sim.pressure / 101325).toFixed(1)} atm</span>
                        </div>
                        <div>
                          <span className="text-slate-500">H₂ Rate:</span>{' '}
                          <span className="font-semibold text-green-700">{sim.h2_production_rate.toFixed(2)} kg/hr</span>
                        </div>
                        <div>
                          <span className="text-slate-500">Conversion:</span>{' '}
                          <span className="font-semibold text-blue-700">{sim.methane_conversion.toFixed(1)}%</span>
                        </div>
                      </div>
                    </div>
                    <div className="flex gap-2 ml-4">
                      <Button
                        onClick={() => viewSimulation(sim.id)}
                        size="sm"
                        variant="outline"
                        data-testid={`view-button-${sim.case_id}`}
                      >
                        <Eye className="w-4 h-4" />
                      </Button>
                      <Button
                        onClick={() => deleteSimulation(sim.id)}
                        size="sm"
                        variant="outline"
                        className="text-red-600 hover:text-red-700 hover:bg-red-50"
                        data-testid={`delete-button-${sim.case_id}`}
                      >
                        <Trash2 className="w-4 h-4" />
                      </Button>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          </ScrollArea>
        )}
      </CardContent>
    </Card>
  );
};

export default SimulationHistory;
