import React, { useEffect, useState } from 'react';
import { Calculator, Sparkles } from 'lucide-react';
import toast from 'react-hot-toast';
import { BudgetBreakdown } from '../components/budget/BudgetBreakdown';
import { BudgetComparison } from '../components/budget/BudgetComparison';
import { BudgetOverview } from '../components/budget/BudgetOverview';
import { ExpenseEntryForm } from '../components/budget/ExpenseEntryForm';
import { ExpenseList } from '../components/budget/ExpenseList';
import { GroupExpenseSplitter } from '../components/budget/GroupExpenseSplitter';
import { Button } from '../components/common/Button';
import { budgetService } from '../services/budgetService';
import type {
  BudgetEstimateRequest,
  BudgetEstimateResponse,
  BudgetOptimizeResponse,
  ExpenseCategory,
  ExpenseItem,
} from '../types/budget';

export const BudgetPage: React.FC = () => {
  const [currency, setCurrency] = useState('INR');
  const [targetBudget, setTargetBudget] = useState('15000');
  const [travellers, setTravellers] = useState('2');
  const [durationDays, setDurationDays] = useState('3');
  const [intercityMode, setIntercityMode] = useState<'car' | 'bus' | 'train' | 'flight'>('train');
  const [intercityFare, setIntercityFare] = useState('2400');

  // Car fuel fields
  const [distanceKm, setDistanceKm] = useState('150');
  const [mileage, setMileage] = useState('16');
  const [fuelPrice, setFuelPrice] = useState('');
  const [tolls, setTolls] = useState('');

  const [localTransport, setLocalTransport] = useState('1200');
  const [nightlyPrice, setNightlyPrice] = useState('2500');
  const [rooms, setRooms] = useState('1');
  const [dailyFood, setDailyFood] = useState('700');
  const [attractions, setAttractions] = useState('');
  const [misc, setMisc] = useState('1000');

  const [calculating, setCalculating] = useState(false);
  const [estimate, setEstimate] = useState<BudgetEstimateResponse | null>(null);
  const [optimization, setOptimization] = useState<BudgetOptimizeResponse | null>(null);
  const [expenses, setExpenses] = useState<ExpenseItem[]>([]);

  useEffect(() => {
    budgetService
      .listExpenses()
      .then(setExpenses)
      .catch(() => setExpenses([]));
  }, []);

  const buildRequest = (): BudgetEstimateRequest => {
    const days = Math.max(1, Number(durationDays) || 1);
    const pax = Math.max(1, Number(travellers) || 1);
    return {
      currency,
      targetBudget: targetBudget ? Number(targetBudget) : null,
      travellers: pax,
      durationDays: days,
      intercityMode,
      intercityFareTotal:
        intercityMode !== 'car' && intercityFare ? Number(intercityFare) : null,
      carFuel:
        intercityMode === 'car'
          ? {
              fuelType: 'Petrol',
              distanceKm: Number(distanceKm) || 0,
              roundTrip: true,
              extraLocalKm: 0,
              vehicleMileageKmPerLitre: Math.max(1, Number(mileage) || 15),
              fuelPricePerLitre: fuelPrice ? Number(fuelPrice) : null,
              tollsTotal: tolls ? Number(tolls) : null,
            }
          : null,
      localTransportTotal: localTransport ? Number(localTransport) : null,
      accommodation: nightlyPrice
        ? {
            nights: Math.max(0, days - 1),
            rooms: Math.max(1, Number(rooms) || 1),
            guests: pax,
            nightlyPrice: Number(nightlyPrice),
            sourceType: 'user_entered',
          }
        : null,
      dailyFoodPerPerson: dailyFood ? Number(dailyFood) : null,
      attractionsTotal: attractions ? Number(attractions) : null,
      miscellaneousTotal: misc ? Number(misc) : null,
    };
  };

  const handleCalculate = async (e: React.FormEvent) => {
    e.preventDefault();
    setCalculating(true);
    try {
      const req = buildRequest();
      const [est, opt] = await Promise.all([
        budgetService.estimate(req),
        budgetService.optimize(req),
      ]);
      setEstimate(est);
      setOptimization(opt);
      toast.success('Budget estimate & optimization updated.');
    } catch (err) {
      toast.error(
        err instanceof Error ? err.message : 'Unable to calculate budget.'
      );
    } finally {
      setCalculating(false);
    }
  };

  const handleAddExpense = async (payload: {
    title: string;
    category: ExpenseCategory;
    amount: number;
    currency: string;
    expenseDate: string;
    payer: string;
    notes?: string;
  }) => {
    const created = await budgetService.createExpense(payload);
    setExpenses((prev) => [created, ...prev]);
    toast.success('Expense recorded.');
  };

  const handleDeleteExpense = async (id: string) => {
    await budgetService.deleteExpense(id);
    setExpenses((prev) => prev.filter((e) => e.id !== id));
    toast('Expense removed.');
  };

  const recordedSpent = expenses.reduce((sum, item) => sum + Number(item.amount), 0);

  return (
    <div className="mx-auto max-w-7xl px-4 py-12 sm:px-6 lg:px-8 lg:py-16 space-y-10">
      <div className="max-w-2xl">
        <span className="inline-flex items-center gap-1.5 rounded-full bg-[#EBF0E5] px-3 py-1 text-xs font-medium text-[#5C6B4B]">
          <Sparkles className="h-3.5 w-3.5" />
          Smart Budget Optimizer
        </span>
        <h1 className="mt-3 font-serif text-4xl font-semibold text-[#20231F] sm:text-5xl">
          Trip Budget &amp; Expenses
        </h1>
        <p className="mt-3 text-sm leading-relaxed text-[#777A72] sm:text-base">
          Estimate expenses transparently with clear source trust labels, track
          daily spending, and split group costs cleanly.
        </p>
      </div>

      {/* Calculator Form */}
      <form
        onSubmit={handleCalculate}
        className="rounded-2xl border border-[#E8E6DF] bg-white p-6 sm:p-8 shadow-xs space-y-6"
      >
        <div className="flex items-center gap-2">
          <Calculator className="h-5 w-5 text-[#8B9B78]" />
          <h2 className="font-serif text-xl font-semibold text-[#20231F]">
            Budget Assumptions
          </h2>
        </div>

        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
          <div>
            <label className="mb-1 block text-xs font-medium text-[#20231F]">
              Currency
            </label>
            <select
              value={currency}
              onChange={(e) => setCurrency(e.target.value)}
              className="w-full rounded-xl border border-[#E8E6DF] bg-[#FAF9F6] px-3 py-2.5 text-sm text-[#20231F]"
            >
              <option value="INR">INR (₹)</option>
              <option value="USD">USD ($)</option>
              <option value="EUR">EUR (€)</option>
              <option value="GBP">GBP (£)</option>
            </select>
          </div>

          <div>
            <label className="mb-1 block text-xs font-medium text-[#20231F]">
              Target Budget (optional)
            </label>
            <input
              type="number"
              min="0"
              value={targetBudget}
              onChange={(e) => setTargetBudget(e.target.value)}
              className="w-full rounded-xl border border-[#E8E6DF] bg-[#FAF9F6] px-3 py-2.5 text-sm text-[#20231F]"
            />
          </div>

          <div>
            <label className="mb-1 block text-xs font-medium text-[#20231F]">
              Travellers
            </label>
            <input
              type="number"
              min="1"
              value={travellers}
              onChange={(e) => setTravellers(e.target.value)}
              className="w-full rounded-xl border border-[#E8E6DF] bg-[#FAF9F6] px-3 py-2.5 text-sm text-[#20231F]"
            />
          </div>

          <div>
            <label className="mb-1 block text-xs font-medium text-[#20231F]">
              Duration (Days)
            </label>
            <input
              type="number"
              min="1"
              value={durationDays}
              onChange={(e) => setDurationDays(e.target.value)}
              className="w-full rounded-xl border border-[#E8E6DF] bg-[#FAF9F6] px-3 py-2.5 text-sm text-[#20231F]"
            />
          </div>

          <div>
            <label className="mb-1 block text-xs font-medium text-[#20231F]">
              Intercity Mode
            </label>
            <select
              value={intercityMode}
              onChange={(e) =>
                setIntercityMode(e.target.value as 'car' | 'bus' | 'train' | 'flight')
              }
              className="w-full rounded-xl border border-[#E8E6DF] bg-[#FAF9F6] px-3 py-2.5 text-sm text-[#20231F]"
            >
              <option value="train">Train</option>
              <option value="bus">Bus</option>
              <option value="car">Car (Fuel Formula)</option>
              <option value="flight">Flight</option>
            </select>
          </div>

          {intercityMode === 'car' ? (
            <>
              <div>
                <label className="mb-1 block text-xs font-medium text-[#20231F]">
                  One-Way Distance (km)
                </label>
                <input
                  type="number"
                  min="0"
                  value={distanceKm}
                  onChange={(e) => setDistanceKm(e.target.value)}
                  className="w-full rounded-xl border border-[#E8E6DF] bg-[#FAF9F6] px-3 py-2.5 text-sm text-[#20231F]"
                />
              </div>
              <div>
                <label className="mb-1 block text-xs font-medium text-[#20231F]">
                  Vehicle Mileage (km/L)
                </label>
                <input
                  type="number"
                  min="1"
                  step="0.1"
                  value={mileage}
                  onChange={(e) => setMileage(e.target.value)}
                  className="w-full rounded-xl border border-[#E8E6DF] bg-[#FAF9F6] px-3 py-2.5 text-sm text-[#20231F]"
                />
              </div>
              <div>
                <label className="mb-1 block text-xs font-medium text-[#20231F]">
                  Fuel Price ({currency}/L)
                </label>
                <input
                  type="number"
                  min="0"
                  step="0.01"
                  value={fuelPrice}
                  onChange={(e) => setFuelPrice(e.target.value)}
                  placeholder="Enter local fuel price"
                  className="w-full rounded-xl border border-[#E8E6DF] bg-[#FAF9F6] px-3 py-2.5 text-sm text-[#20231F]"
                />
              </div>
              <div>
                <label className="mb-1 block text-xs font-medium text-[#20231F]">
                  Tolls (optional)
                </label>
                <input
                  type="number"
                  min="0"
                  value={tolls}
                  onChange={(e) => setTolls(e.target.value)}
                  className="w-full rounded-xl border border-[#E8E6DF] bg-[#FAF9F6] px-3 py-2.5 text-sm text-[#20231F]"
                />
              </div>
            </>
          ) : (
            <div>
              <label className="mb-1 block text-xs font-medium text-[#20231F]">
                Intercity Fare Total ({currency})
              </label>
              <input
                type="number"
                min="0"
                value={intercityFare}
                onChange={(e) => setIntercityFare(e.target.value)}
                placeholder="Leave empty if unknown"
                className="w-full rounded-xl border border-[#E8E6DF] bg-[#FAF9F6] px-3 py-2.5 text-sm text-[#20231F]"
              />
            </div>
          )}

          <div>
            <label className="mb-1 block text-xs font-medium text-[#20231F]">
              Local Transport ({currency})
            </label>
            <input
              type="number"
              min="0"
              value={localTransport}
              onChange={(e) => setLocalTransport(e.target.value)}
              className="w-full rounded-xl border border-[#E8E6DF] bg-[#FAF9F6] px-3 py-2.5 text-sm text-[#20231F]"
            />
          </div>

          <div>
            <label className="mb-1 block text-xs font-medium text-[#20231F]">
              Hotel Nightly Rate ({currency})
            </label>
            <input
              type="number"
              min="0"
              value={nightlyPrice}
              onChange={(e) => setNightlyPrice(e.target.value)}
              className="w-full rounded-xl border border-[#E8E6DF] bg-[#FAF9F6] px-3 py-2.5 text-sm text-[#20231F]"
            />
          </div>

          <div>
            <label className="mb-1 block text-xs font-medium text-[#20231F]">
              Rooms
            </label>
            <input
              type="number"
              min="1"
              value={rooms}
              onChange={(e) => setRooms(e.target.value)}
              className="w-full rounded-xl border border-[#E8E6DF] bg-[#FAF9F6] px-3 py-2.5 text-sm text-[#20231F]"
            />
          </div>

          <div>
            <label className="mb-1 block text-xs font-medium text-[#20231F]">
              Daily Food / Person ({currency})
            </label>
            <input
              type="number"
              min="0"
              value={dailyFood}
              onChange={(e) => setDailyFood(e.target.value)}
              className="w-full rounded-xl border border-[#E8E6DF] bg-[#FAF9F6] px-3 py-2.5 text-sm text-[#20231F]"
            />
          </div>

          <div>
            <label className="mb-1 block text-xs font-medium text-[#20231F]">
              Attractions ({currency}, optional)
            </label>
            <input
              type="number"
              min="0"
              value={attractions}
              onChange={(e) => setAttractions(e.target.value)}
              placeholder="Leave empty if unknown"
              className="w-full rounded-xl border border-[#E8E6DF] bg-[#FAF9F6] px-3 py-2.5 text-sm text-[#20231F]"
            />
          </div>

          <div>
            <label className="mb-1 block text-xs font-medium text-[#20231F]">
              Miscellaneous ({currency})
            </label>
            <input
              type="number"
              min="0"
              value={misc}
              onChange={(e) => setMisc(e.target.value)}
              className="w-full rounded-xl border border-[#E8E6DF] bg-[#FAF9F6] px-3 py-2.5 text-sm text-[#20231F]"
            />
          </div>
        </div>

        <Button type="submit" variant="primary" size="lg" disabled={calculating}>
          <Calculator className="h-4 w-4" />
          {calculating ? 'Calculating...' : 'Calculate Trip Budget'}
        </Button>
      </form>

      {estimate && (
        <div className="space-y-6">
          <BudgetOverview estimate={estimate} recordedSpent={recordedSpent} />
          <BudgetBreakdown estimate={estimate} />
          <BudgetComparison optimization={optimization} />
        </div>
      )}

      {/* Daily Expense Tracker */}
      <div className="space-y-4">
        <ExpenseEntryForm currency={currency} onAdd={handleAddExpense} />
        <ExpenseList expenses={expenses} onDelete={handleDeleteExpense} />
      </div>

      {/* Group Expense Splitter */}
      <GroupExpenseSplitter currency={currency} />
    </div>
  );
};
