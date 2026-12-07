import { useState } from 'react';
import { apiFetch } from '../api/client';
import { Play } from 'lucide-react';

const TODAY = new Date().toLocaleDateString('en-CA');

const PRESETS = {
  locations: {
    query: `query {
  locations {
    id
    name
    area
    category
    latitude
    longitude
  }
}`,
    variables: {},
  },
  location: {
    query: `query($id: ID!) {
  location(id: $id) {
    id
    name
    area
    foods { id name portionGram }
  }
}`,
    variables: { id: '1' },
  },
  foods: {
    query: `query {
  foods {
    id
    name
    brand
    category
    portionGram
    nutrition { calories protein fat carbs }
  }
}`,
    variables: {},
  },
  food: {
    query: `query($id: ID!) {
  food(id: $id) {
    id
    name
    nutrition { calories protein fat carbs }
  }
}`,
    variables: { id: '1' },
  },
  foodLogs: {
    query: `query($date: String) {
  foodLogs(date: $date) {
    id
    name
    portionGram
    mealTime
    nutrition { calories protein fat carbs }
  }
}`,
    variables: { date: TODAY },
  },
  nutritionSummary: {
    query: `query($date: String) {
  nutritionSummary(date: $date) {
    date
    itemCount
    totals { calories protein fat carbs }
    untadEnvironment {
      location
      weather { temperatureC condition hydrationTip }
    }
  }
}`,
    variables: { date: TODAY },
  },
  createFoodLog: {
    query: `mutation($input: FoodLogInput!) {
  createFoodLog(input: $input) {
    id
    name
    portionGram
    mealTime
  }
}`,
    variables: {
      input: {
        name: 'Nasi Kuning Cakalang Palu',
        locationId: 1,
        foodId: 4,
        portionGram: 280,
        nutrition: { calories: 460, protein: 24, fat: 15, carbs: 56 },
        mealTime: 'sarapan',
        notes: 'Dari GraphQL Explorer',
      },
    },
  },
  updateFoodLog: {
    query: `mutation($id: ID!, $input: FoodLogInput!) {
  updateFoodLog(id: $id, input: $input) {
    id
    name
    notes
  }
}`,
    variables: {
      id: '1',
      input: {
        name: 'Nasi Kuning Cakalang Palu',
        locationId: 1,
        foodId: 4,
        portionGram: 300,
        nutrition: { calories: 490, protein: 25, fat: 16, carbs: 60 },
        mealTime: 'sarapan',
        notes: 'Diperbarui dari GraphQL Explorer',
      },
    },
  },
  deleteFoodLog: {
    query: `mutation($id: ID!) {
  deleteFoodLog(id: $id) {
    message
    deletedId
    deletedCount
  }
}`,
    variables: { id: '1' },
  },
  createFood: {
    query: `mutation($input: FoodInput!) {
  createFood(input: $input) {
    id
    name
  }
}`,
    variables: {
      input: {
        name: 'Es Pisang Ijo Palu',
        brand: 'Kuliner Khas Palu',
        category: 'makanan_khas_palu',
        locationId: 3,
        portionGram: 220,
        nutrition: { calories: 320, protein: 5, fat: 8, carbs: 58 },
      },
    },
  },
  deleteFood: {
    query: `mutation($id: ID!) {
  deleteFood(id: $id) {
    message
    deletedId
    deletedCount
  }
}`,
    variables: { id: '1' },
  },
};

export default function GraphqlPlayground() {
  const [query, setQuery] = useState(PRESETS.locations.query);
  const [variablesText, setVariablesText] = useState(JSON.stringify(PRESETS.locations.variables, null, 2));
  const [result, setResult] = useState(null);
  const [loading, setLoading] = useState(false);

  const selectPreset = (key) => {
    setQuery(PRESETS[key].query);
    setVariablesText(JSON.stringify(PRESETS[key].variables, null, 2));
  };

  const runQuery = async () => {
    setLoading(true);
    try {
      const variables = variablesText.trim() ? JSON.parse(variablesText) : {};
      const res = await apiFetch('/graphql', {
        method: 'POST',
        body: JSON.stringify({ query, variables }),
      });
      setResult(res);
    } catch (err) {
      setResult({ error: err.message, details: err.data || null });
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="space-y-5">
      <div>
        <h1 className="text-2xl font-bold text-slate-900">GraphQL Explorer</h1>
        <p className="text-sm text-slate-500">Uji query dan mutation GraphQL secara langsung</p>
      </div>

      {/* Tombol Preset */}
      <div className="flex flex-wrap gap-2">
        {Object.keys(PRESETS).map((key) => (
          <button
            key={key}
            onClick={() => selectPreset(key)}
            className="px-3 py-1.5 text-xs font-mono bg-white border border-slate-300 hover:border-emerald-500 rounded-lg"
          >
            {key}
          </button>
        ))}
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
        <div className="space-y-3">
          <div className="bg-slate-900 rounded-2xl p-4">
            <label className="block text-xs font-mono text-slate-400 mb-2">Query / Mutation</label>
            <textarea
              rows={12}
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              className="w-full bg-slate-950 text-emerald-300 font-mono text-xs p-3 rounded-xl border border-slate-800 focus:outline-none"
            />
          </div>

          <div className="bg-slate-900 rounded-2xl p-4">
            <label className="block text-xs font-mono text-slate-400 mb-2">Variables (JSON)</label>
            <textarea
              rows={4}
              value={variablesText}
              onChange={(e) => setVariablesText(e.target.value)}
              className="w-full bg-slate-950 text-sky-300 font-mono text-xs p-3 rounded-xl border border-slate-800 focus:outline-none"
            />
          </div>

          <button
            onClick={runQuery}
            disabled={loading}
            className="inline-flex items-center gap-2 bg-emerald-600 hover:bg-emerald-700 text-white px-5 py-2.5 rounded-xl text-sm font-medium"
          >
            <Play className="w-4 h-4" />
            <span>{loading ? 'Menjalankan...' : 'Jalankan Query'}</span>
          </button>
        </div>

        <div className="bg-slate-900 rounded-2xl p-4 flex flex-col">
          <span className="text-xs font-mono text-slate-400 mb-2">Response JSON</span>
          <pre className="flex-1 bg-slate-950 text-amber-200 font-mono text-xs p-4 rounded-xl border border-slate-800 overflow-auto max-h-[520px]">
            {result ? JSON.stringify(result, null, 2) : '// Hasil eksekusi GraphQL akan muncul di sini'}
          </pre>
        </div>
      </div>
    </div>
  );
}