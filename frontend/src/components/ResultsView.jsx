import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Separator } from '@/components/ui/separator';
import { Flame, Gauge, Activity, Beaker, TrendingUp, Clock } from 'lucide-react';

const ResultsView = ({ results }) => {
  const MetricCard = ({ title, value, unit, icon: Icon, color }) => (
    <div className={`bg-gradient-to-br ${color} rounded-xl p-6 shadow-lg`} data-testid={`metric-${title.toLowerCase().replace(/\s+/g, '-')}`}>
      <div className="flex items-start justify-between mb-3">
        <div className={`w-12 h-12 bg-white/20 backdrop-blur-sm rounded-lg flex items-center justify-center`}>
          <Icon className="w-6 h-6 text-white" />
        </div>
      </div>
      <div className="text-white/80 text-sm mb-1">{title}</div>
      <div className="text-3xl font-bold text-white">
        {value}
        <span className="text-lg font-normal ml-2 text-white/80">{unit}</span>
      </div>
    </div>
  );

  return (
    <div className="space-y-6" data-testid="results-view">
      {/* Key Metrics */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
        <MetricCard
          title="H₂ Production Rate"
          value={results.hydrogen_production.rate_kg_per_hr.toFixed(2)}
          unit="kg/hr"
          icon={Flame}
          color="from-green-500 to-emerald-600"
        />
        <MetricCard
          title="Methane Conversion"
          value={results.conversion_efficiency.methane_conversion.toFixed(1)}
          unit="%"
          icon={Activity}
          color="from-blue-500 to-cyan-600"
        />
        <MetricCard
          title="H₂ Purity"
          value={results.hydrogen_production.purity.toFixed(1)}
          unit="%"
          icon={Beaker}
          color="from-purple-500 to-pink-600"
        />
        <MetricCard
          title="H₂ Yield"
          value={results.conversion_efficiency.hydrogen_yield.toFixed(1)}
          unit="%"
          icon={TrendingUp}
          color="from-orange-500 to-red-600"
        />
      </div>

      {/* Detailed Results */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Input Parameters */}
        <Card className="shadow-lg border-0 bg-white/90 backdrop-blur" data-testid="input-parameters-card">
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <Gauge className="w-5 h-5 text-blue-600" />
              Input Parameters
            </CardTitle>
            <CardDescription>Simulation configuration</CardDescription>
          </CardHeader>
          <CardContent className="space-y-3">
            <div className="grid grid-cols-2 gap-3 text-sm">
              <div>
                <div className="text-slate-500">Temperature</div>
                <div className="font-semibold text-slate-900">{results.input_parameters.temperature.toFixed(2)} K</div>
              </div>
              <div>
                <div className="text-slate-500">Pressure</div>
                <div className="font-semibold text-slate-900">{(results.input_parameters.pressure / 101325).toFixed(2)} atm</div>
              </div>
              <div>
                <div className="text-slate-500">CH₄ Flow</div>
                <div className="font-semibold text-slate-900">{results.input_parameters.methane_flow_rate.toFixed(4)} kg/s</div>
              </div>
              <div>
                <div className="text-slate-500">H₂O Flow</div>
                <div className="font-semibold text-slate-900">{results.input_parameters.steam_flow_rate.toFixed(4)} kg/s</div>
              </div>
              <div>
                <div className="text-slate-500">S/C Ratio</div>
                <div className="font-semibold text-slate-900">{results.input_parameters.steam_to_methane_ratio.toFixed(2)}</div>
              </div>
              <div>
                <div className="text-slate-500">Reactor Length</div>
                <div className="font-semibold text-slate-900">{results.input_parameters.reactor_length.toFixed(2)} m</div>
              </div>
            </div>
          </CardContent>
        </Card>

        {/* Product Composition */}
        <Card className="shadow-lg border-0 bg-white/90 backdrop-blur" data-testid="product-composition-card">
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <Beaker className="w-5 h-5 text-cyan-600" />
              Product Composition
            </CardTitle>
            <CardDescription>Outlet gas composition (mole fractions)</CardDescription>
          </CardHeader>
          <CardContent>
            <div className="space-y-3">
              {[
                { name: 'H₂', value: results.product_composition.H2_mole_fraction, color: 'bg-green-500' },
                { name: 'CO₂', value: results.product_composition.CO2_mole_fraction, color: 'bg-blue-500' },
                { name: 'CO', value: results.product_composition.CO_mole_fraction, color: 'bg-orange-500' },
                { name: 'H₂O', value: results.product_composition.H2O_mole_fraction, color: 'bg-cyan-500' },
                { name: 'CH₄', value: results.product_composition.CH4_mole_fraction, color: 'bg-slate-500' }
              ].map((species) => (
                <div key={species.name} className="space-y-1">
                  <div className="flex justify-between text-sm">
                    <span className="font-medium text-slate-700">{species.name}</span>
                    <span className="font-semibold text-slate-900">{(species.value * 100).toFixed(2)}%</span>
                  </div>
                  <div className="w-full bg-slate-200 rounded-full h-2 overflow-hidden">
                    <div
                      className={`${species.color} h-full rounded-full transition-all duration-500`}
                      style={{ width: `${species.value * 100}%` }}
                    />
                  </div>
                </div>
              ))}
            </div>
          </CardContent>
        </Card>
      </div>

      {/* Temperature & Pressure Profiles */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Temperature Profile */}
        <Card className="shadow-lg border-0 bg-white/90 backdrop-blur" data-testid="temperature-profile-card">
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <Activity className="w-5 h-5 text-red-600" />
              Temperature Profile
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="space-y-4">
              <div className="grid grid-cols-3 gap-3 text-sm">
                <div className="bg-red-50 rounded-lg p-3">
                  <div className="text-red-600 text-xs font-medium">Inlet</div>
                  <div className="text-red-900 font-bold text-lg">{results.temperature_profile.inlet_K.toFixed(1)} K</div>
                </div>
                <div className="bg-orange-50 rounded-lg p-3">
                  <div className="text-orange-600 text-xs font-medium">Average</div>
                  <div className="text-orange-900 font-bold text-lg">{results.temperature_profile.average_K.toFixed(1)} K</div>
                </div>
                <div className="bg-yellow-50 rounded-lg p-3">
                  <div className="text-yellow-600 text-xs font-medium">Outlet</div>
                  <div className="text-yellow-900 font-bold text-lg">{results.temperature_profile.outlet_K.toFixed(1)} K</div>
                </div>
              </div>
              <div className="bg-slate-50 rounded-lg p-4 max-h-48 overflow-y-auto">
                <table className="w-full text-sm">
                  <thead className="text-xs text-slate-600 border-b">
                    <tr>
                      <th className="text-left pb-2">Position (m)</th>
                      <th className="text-right pb-2">Temperature (K)</th>
                    </tr>
                  </thead>
                  <tbody className="text-slate-900">
                    {results.temperature_profile.profile_data.map((point, idx) => (
                      <tr key={idx} className="border-b border-slate-200 last:border-0">
                        <td className="py-1.5">{point.position_m.toFixed(2)}</td>
                        <td className="text-right font-medium">{point.temperature_K.toFixed(2)}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          </CardContent>
        </Card>

        {/* Pressure Profile */}
        <Card className="shadow-lg border-0 bg-white/90 backdrop-blur" data-testid="pressure-profile-card">
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <Gauge className="w-5 h-5 text-blue-600" />
              Pressure Profile
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="space-y-4">
              <div className="grid grid-cols-3 gap-3 text-sm">
                <div className="bg-blue-50 rounded-lg p-3">
                  <div className="text-blue-600 text-xs font-medium">Inlet</div>
                  <div className="text-blue-900 font-bold text-lg">{results.pressure_profile.inlet_atm.toFixed(2)} atm</div>
                </div>
                <div className="bg-cyan-50 rounded-lg p-3">
                  <div className="text-cyan-600 text-xs font-medium">Drop</div>
                  <div className="text-cyan-900 font-bold text-lg">{results.pressure_profile.pressure_drop_atm.toFixed(3)} atm</div>
                </div>
                <div className="bg-teal-50 rounded-lg p-3">
                  <div className="text-teal-600 text-xs font-medium">Outlet</div>
                  <div className="text-teal-900 font-bold text-lg">{results.pressure_profile.outlet_atm.toFixed(2)} atm</div>
                </div>
              </div>
              <div className="bg-slate-50 rounded-lg p-4 max-h-48 overflow-y-auto">
                <table className="w-full text-sm">
                  <thead className="text-xs text-slate-600 border-b">
                    <tr>
                      <th className="text-left pb-2">Position (m)</th>
                      <th className="text-right pb-2">Pressure (atm)</th>
                    </tr>
                  </thead>
                  <tbody className="text-slate-900">
                    {results.pressure_profile.profile_data.map((point, idx) => (
                      <tr key={idx} className="border-b border-slate-200 last:border-0">
                        <td className="py-1.5">{point.position_m.toFixed(2)}</td>
                        <td className="text-right font-medium">{point.pressure_atm.toFixed(3)}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          </CardContent>
        </Card>
      </div>

      {/* Performance Metrics */}
      <Card className="shadow-lg border-0 bg-white/90 backdrop-blur" data-testid="performance-metrics-card">
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <Clock className="w-5 h-5 text-purple-600" />
            Performance Metrics
          </CardTitle>
        </CardHeader>
        <CardContent>
          <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
            <div className="bg-purple-50 rounded-lg p-4">
              <div className="text-purple-600 text-sm font-medium mb-1">Space Velocity</div>
              <div className="text-purple-900 font-bold text-xl">{results.performance_metrics['space_velocity_h-1'].toFixed(1)} h⁻¹</div>
            </div>
            <div className="bg-indigo-50 rounded-lg p-4">
              <div className="text-indigo-600 text-sm font-medium mb-1">Residence Time</div>
              <div className="text-indigo-900 font-bold text-xl">{results.performance_metrics.residence_time_s.toFixed(2)} s</div>
            </div>
            <div className="bg-pink-50 rounded-lg p-4">
              <div className="text-pink-600 text-sm font-medium mb-1">Heat Duty</div>
              <div className="text-pink-900 font-bold text-xl">{results.performance_metrics.energy_requirement_kW.toFixed(1)} kW</div>
            </div>
            <div className="bg-rose-50 rounded-lg p-4">
              <div className="text-rose-600 text-sm font-medium mb-1">Reactor Volume</div>
              <div className="text-rose-900 font-bold text-xl">{results.performance_metrics.reactor_volume_m3.toFixed(3)} m³</div>
            </div>
          </div>
        </CardContent>
      </Card>

      {/* Simulation Info */}
      <Card className="shadow-lg border-0 bg-gradient-to-r from-slate-50 to-slate-100">
        <CardContent className="pt-6">
          <div className="flex items-center justify-between text-sm text-slate-600">
            <div>
              <span className="font-medium">Case ID:</span> {results.case_id}
            </div>
            <div>
              <span className="font-medium">Mode:</span>{' '}
              <Badge variant="outline" className={results.simulation_mode === 'MFIX CFD' ? 'bg-purple-100 text-purple-700 border-purple-300' : 'bg-green-100 text-green-700 border-green-300'}>
                {results.simulation_mode || 'Analytical'}
              </Badge>
            </div>
            <div>
              <span className="font-medium">Simulation Time:</span> {results.simulation_time?.toFixed(2)}s
            </div>
            <div>
              <span className="font-medium">Status:</span>{' '}
              <Badge variant="outline" className="bg-green-100 text-green-700 border-green-300">
                {results.status}
              </Badge>
            </div>
          </div>
        </CardContent>
      </Card>
    </div>
  );
};

export default ResultsView;
