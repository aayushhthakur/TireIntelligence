import { useState } from 'react'
import axios from 'axios'
import { ChevronDown, ChevronUp, Loader2, Search, CheckCircle } from 'lucide-react'

const DEFAULTS = {
  customer_profile: {
    name: '',
    location: '',
    occupation: '',
    socio_economic_status: 'mid',
  },
  vehicle_specifications: {
    make: '',
    model: '',
    year: new Date().getFullYear(),
    kerb_weight_kg: 1800,
    torque_nm: 350,
    drivetrain: 'AWD',
    vehicle_class: 'suv',
    tyre_size: '265/65R17',
  },
  road_weather_data: {
    region_type: 'mountain',
    min_temp_c: 0,
    max_temp_c: 38,
    annual_rainfall_mm: 1200,
    snow_days_per_year: 20,
    road_quality: 'fair',
  },
  budget_range: 'mid',
  usage_patterns: {
    driving_style: 'normal',
    annual_km: 30000,
    primary_use: 'mixed',
    typical_load_kg: 200,
  },
}

// Quick-fill presets
const PRESETS = {
  'HP Salesman (Hilux)': {
    customer_profile: {
      name: 'Rajesh Kumar',
      location: 'Shimla, Himachal Pradesh',
      occupation: 'Salesman',
      socio_economic_status: 'mid',
    },
    vehicle_specifications: {
      make: 'Toyota',
      model: 'Hilux',
      year: 2023,
      kerb_weight_kg: 1910,
      torque_nm: 500,
      drivetrain: '4WD',
      vehicle_class: 'truck',
      tyre_size: '265/65R17',
    },
    road_weather_data: {
      region_type: 'mountain',
      min_temp_c: -5,
      max_temp_c: 45,
      annual_rainfall_mm: 1600,
      snow_days_per_year: 40,
      road_quality: 'fair',
    },
    budget_range: 'mid',
    usage_patterns: {
      driving_style: 'aggressive',
      annual_km: 40000,
      primary_use: 'commercial',
      typical_load_kg: 400,
    },
  },
  'Urban Commuter (Sedan)': {
    customer_profile: {
      name: 'Priya Sharma',
      location: 'Mumbai, Maharashtra',
      occupation: 'IT Professional',
      socio_economic_status: 'high',
    },
    vehicle_specifications: {
      make: 'Honda',
      model: 'City',
      year: 2024,
      kerb_weight_kg: 1140,
      torque_nm: 145,
      drivetrain: 'FWD',
      vehicle_class: 'sedan',
      tyre_size: '195/55R16',
    },
    road_weather_data: {
      region_type: 'urban',
      min_temp_c: 18,
      max_temp_c: 40,
      annual_rainfall_mm: 2200,
      snow_days_per_year: 0,
      road_quality: 'good',
    },
    budget_range: 'premium',
    usage_patterns: {
      driving_style: 'eco',
      annual_km: 18000,
      primary_use: 'commute',
      typical_load_kg: 50,
    },
  },
  'Rural Farmer (Pickup)': {
    customer_profile: {
      name: 'Amarjit Singh',
      location: 'Ludhiana, Punjab',
      occupation: 'Farmer',
      socio_economic_status: 'low',
    },
    vehicle_specifications: {
      make: 'Mahindra',
      model: 'Bolero Pikup',
      year: 2020,
      kerb_weight_kg: 1560,
      torque_nm: 195,
      drivetrain: '4WD',
      vehicle_class: 'truck',
      tyre_size: '205/80R16',
    },
    road_weather_data: {
      region_type: 'rural',
      min_temp_c: 5,
      max_temp_c: 46,
      annual_rainfall_mm: 700,
      snow_days_per_year: 3,
      road_quality: 'poor',
    },
    budget_range: 'budget',
    usage_patterns: {
      driving_style: 'normal',
      annual_km: 25000,
      primary_use: 'mixed',
      typical_load_kg: 700,
    },
  },
}

function Section({ title, children, defaultOpen = true }) {
  const [open, setOpen] = useState(defaultOpen)
  return (
    <div className="card">
      <button
        type="button"
        onClick={() => setOpen((o) => !o)}
        className="w-full flex items-center justify-between text-sm font-semibold text-slate-200 mb-0"
      >
        {title}
        {open ? <ChevronUp size={16} /> : <ChevronDown size={16} />}
      </button>
      {open && <div className="mt-4 grid grid-cols-2 gap-x-4 gap-y-3">{children}</div>}
    </div>
  )
}

function Field({ label, span, children }) {
  return (
    <div className={span === 2 ? 'col-span-2' : ''}>
      <label className="label">{label}</label>
      {children}
    </div>
  )
}

export default function InputForm({ onSubmit, loading }) {
  const [form, setForm] = useState(DEFAULTS)
  const [vehicleQuery, setVehicleQuery] = useState('')
  const [lookupLoading, setLookupLoading] = useState(false)
  const [lookupNote, setLookupNote] = useState(null)
  const [lookupError, setLookupError] = useState(null)

  const lookupVehicle = async () => {
    if (!vehicleQuery.trim()) return
    setLookupLoading(true)
    setLookupNote(null)
    setLookupError(null)
    try {
      const res = await axios.post('/api/vehicle-lookup', { query: vehicleQuery })
      const d = res.data
      setForm((f) => ({
        ...f,
        vehicle_specifications: {
          make: d.make ?? f.vehicle_specifications.make,
          model: d.model ?? f.vehicle_specifications.model,
          year: d.year ?? f.vehicle_specifications.year,
          kerb_weight_kg: d.kerb_weight_kg ?? f.vehicle_specifications.kerb_weight_kg,
          torque_nm: d.torque_nm ?? f.vehicle_specifications.torque_nm,
          drivetrain: d.drivetrain ?? f.vehicle_specifications.drivetrain,
          vehicle_class: d.vehicle_class ?? f.vehicle_specifications.vehicle_class,
          tyre_size: d.tyre_size ?? f.vehicle_specifications.tyre_size,
        },
      }))
      setLookupNote(d.confidence_note ?? 'Specs auto-filled successfully.')
    } catch (e) {
      setLookupError(e.response?.data?.detail ?? 'Lookup failed')
    } finally {
      setLookupLoading(false)
    }
  }

  const set = (section, key, value) => {
    setForm((f) =>
      section
        ? { ...f, [section]: { ...f[section], [key]: value } }
        : { ...f, [key]: value }
    )
  }

  const applyPreset = (name) => {
    setForm({ ...DEFAULTS, ...PRESETS[name] })
  }

  const handleSubmit = (e) => {
    e.preventDefault()
    onSubmit(form)
  }

  const cp = form.customer_profile
  const vs = form.vehicle_specifications
  const rw = form.road_weather_data
  const up = form.usage_patterns

  return (
    <form onSubmit={handleSubmit} className="space-y-4">
      {/* Presets */}
      <div className="flex gap-2 flex-wrap">
        <span className="text-xs text-slate-500 self-center">Quick fill:</span>
        {Object.keys(PRESETS).map((name) => (
          <button
            key={name}
            type="button"
            onClick={() => applyPreset(name)}
            className="btn-ghost text-xs py-1 px-3"
          >
            {name}
          </button>
        ))}
      </div>

      {/* Customer Profile */}
      <Section title="Customer Profile">
        <Field label="Full Name" span={2}>
          <input className="input" value={cp.name}
            onChange={(e) => set('customer_profile', 'name', e.target.value)}
            placeholder="e.g. Rajesh Kumar" required />
        </Field>
        <Field label="Location">
          <input className="input" value={cp.location}
            onChange={(e) => set('customer_profile', 'location', e.target.value)}
            placeholder="e.g. Shimla, HP" required />
        </Field>
        <Field label="Occupation">
          <input className="input" value={cp.occupation}
            onChange={(e) => set('customer_profile', 'occupation', e.target.value)}
            placeholder="e.g. Salesman" required />
        </Field>
        <Field label="Socio-Economic Status" span={2}>
          <select className="select" value={cp.socio_economic_status}
            onChange={(e) => set('customer_profile', 'socio_economic_status', e.target.value)}>
            <option value="low">Low</option>
            <option value="mid">Mid</option>
            <option value="high">High</option>
          </select>
        </Field>
      </Section>

      {/* Vehicle Specifications */}
      <Section title="Vehicle Specifications">
        {/* ── AI Vehicle Lookup ── */}
        <div className="col-span-2 mb-1">
          <label className="label">Auto-fill from vehicle name</label>
          <div className="flex gap-2">
            <input
              className="input flex-1"
              value={vehicleQuery}
              onChange={(e) => setVehicleQuery(e.target.value)}
              onKeyDown={(e) => e.key === 'Enter' && (e.preventDefault(), lookupVehicle())}
              placeholder='e.g. "Toyota Hilux 2023" or "Honda City"'
            />
            <button
              type="button"
              onClick={lookupVehicle}
              disabled={lookupLoading || !vehicleQuery.trim()}
              className="btn-primary flex items-center gap-2 px-4 whitespace-nowrap"
            >
              {lookupLoading
                ? <Loader2 size={15} className="animate-spin" />
                : <Search size={15} />}
              {lookupLoading ? 'Looking up…' : 'Lookup'}
            </button>
          </div>
          {lookupNote && (
            <p className="text-xs text-bull flex items-center gap-1 mt-1">
              <CheckCircle size={12} /> {lookupNote}
            </p>
          )}
          {lookupError && (
            <p className="text-xs text-bear mt-1">{lookupError}</p>
          )}
        </div>

        <Field label="Make">
          <input className="input" value={vs.make}
            onChange={(e) => set('vehicle_specifications', 'make', e.target.value)}
            placeholder="Toyota" required />
        </Field>
        <Field label="Model">
          <input className="input" value={vs.model}
            onChange={(e) => set('vehicle_specifications', 'model', e.target.value)}
            placeholder="Hilux" required />
        </Field>
        <Field label="Year">
          <input className="input" type="number" value={vs.year}
            onChange={(e) => set('vehicle_specifications', 'year', +e.target.value)}
            min={2000} max={2030} />
        </Field>
        <Field label="Kerb Weight (kg)">
          <input className="input" type="number" value={vs.kerb_weight_kg}
            onChange={(e) => set('vehicle_specifications', 'kerb_weight_kg', +e.target.value)} />
        </Field>
        <Field label="Torque (Nm)">
          <input className="input" type="number" value={vs.torque_nm}
            onChange={(e) => set('vehicle_specifications', 'torque_nm', +e.target.value)} />
        </Field>
        <Field label="Drivetrain">
          <select className="select" value={vs.drivetrain}
            onChange={(e) => set('vehicle_specifications', 'drivetrain', e.target.value)}>
            {['FWD', 'RWD', 'AWD', '4WD'].map((d) => <option key={d}>{d}</option>)}
          </select>
        </Field>
        <Field label="Vehicle Class">
          <select className="select" value={vs.vehicle_class}
            onChange={(e) => set('vehicle_specifications', 'vehicle_class', e.target.value)}>
            {['micro', 'sedan', 'suv', 'truck', 'van'].map((c) => (
              <option key={c}>{c}</option>
            ))}
          </select>
        </Field>
        <Field label="Tyre Size">
          <input className="input" value={vs.tyre_size}
            onChange={(e) => set('vehicle_specifications', 'tyre_size', e.target.value)}
            placeholder="265/65R17" required />
        </Field>
      </Section>

      {/* Road & Weather */}
      <Section title="Road & Weather Data">
        <Field label="Region Type">
          <select className="select" value={rw.region_type}
            onChange={(e) => set('road_weather_data', 'region_type', e.target.value)}>
            {['urban', 'suburban', 'rural', 'mountain', 'highway'].map((r) => (
              <option key={r}>{r}</option>
            ))}
          </select>
        </Field>
        <Field label="Road Quality">
          <select className="select" value={rw.road_quality}
            onChange={(e) => set('road_weather_data', 'road_quality', e.target.value)}>
            {['excellent', 'good', 'fair', 'poor'].map((q) => (
              <option key={q}>{q}</option>
            ))}
          </select>
        </Field>
        <Field label="Min Temp (°C)">
          <input className="input" type="number" value={rw.min_temp_c}
            onChange={(e) => set('road_weather_data', 'min_temp_c', +e.target.value)} />
        </Field>
        <Field label="Max Temp (°C)">
          <input className="input" type="number" value={rw.max_temp_c}
            onChange={(e) => set('road_weather_data', 'max_temp_c', +e.target.value)} />
        </Field>
        <Field label="Annual Rainfall (mm)">
          <input className="input" type="number" value={rw.annual_rainfall_mm}
            onChange={(e) => set('road_weather_data', 'annual_rainfall_mm', +e.target.value)} />
        </Field>
        <Field label="Snow Days / Year">
          <input className="input" type="number" value={rw.snow_days_per_year}
            onChange={(e) => set('road_weather_data', 'snow_days_per_year', +e.target.value)} />
        </Field>
      </Section>

      {/* Usage & Budget */}
      <Section title="Usage Patterns & Budget">
        <Field label="Driving Style">
          <select className="select" value={up.driving_style}
            onChange={(e) => set('usage_patterns', 'driving_style', e.target.value)}>
            {['eco', 'normal', 'aggressive'].map((s) => <option key={s}>{s}</option>)}
          </select>
        </Field>
        <Field label="Primary Use">
          <select className="select" value={up.primary_use}
            onChange={(e) => set('usage_patterns', 'primary_use', e.target.value)}>
            {['commute', 'commercial', 'offroad', 'mixed'].map((u) => (
              <option key={u}>{u}</option>
            ))}
          </select>
        </Field>
        <Field label="Annual KM">
          <input className="input" type="number" value={up.annual_km}
            onChange={(e) => set('usage_patterns', 'annual_km', +e.target.value)} />
        </Field>
        <Field label="Typical Load (kg)">
          <input className="input" type="number" value={up.typical_load_kg}
            onChange={(e) => set('usage_patterns', 'typical_load_kg', +e.target.value)} />
        </Field>
        <Field label="Budget Range" span={2}>
          <div className="grid grid-cols-3 gap-2">
            {['budget', 'mid', 'premium'].map((b) => (
              <button
                key={b}
                type="button"
                onClick={() => setForm((f) => ({ ...f, budget_range: b }))}
                className={`py-2 rounded-lg text-sm font-medium border transition-colors capitalize
                  ${form.budget_range === b
                    ? 'border-electric bg-electric/10 text-electric'
                    : 'border-navy-600 text-slate-400 hover:border-slate-500'}`}
              >
                {b}
              </button>
            ))}
          </div>
        </Field>
      </Section>

      <button type="submit" disabled={loading} className="btn-primary w-full flex items-center justify-center gap-2">
        {loading ? (
          <>
            <Loader2 size={18} className="animate-spin" />
            Analysing with 6 AI Agents…
          </>
        ) : (
          'Generate Recommendation'
        )}
      </button>
    </form>
  )
}
