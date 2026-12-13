import { guessCategory, today, type Bank, type Expense, type Snapshot } from './model';

const demoBanks: Bank[] = [
  { id: 'b0000000-0000-4000-8000-000000000001', name: 'HDFC', last_four: '4821', color: '#31569B' },
  { id: 'b0000000-0000-4000-8000-000000000002', name: 'SBI', last_four: '9024', color: '#3178AD' },
  { id: 'b0000000-0000-4000-8000-000000000003', name: 'ICICI', last_four: '1746', color: '#C56833' },
  { id: 'b0000000-0000-4000-8000-000000000004', name: 'Cash', last_four: null, color: '#218468' },
];

const samples: [string, number, number, number][] = [
  ['Groceries at DMart', 1240, 0, 1], ['Metro recharge', 360, 1, 2], ['Coffee with Riya', 240, 3, 3],
  ['New running shoes', 2090, 0, 4], ['Electricity bill', 1800, 2, 5], ['Dinner with friends', 860, 0, 7],
  ['Uber to work', 420, 1, 8], ['Pharmacy', 550, 2, 9], ['Chai and snacks', 180, 3, 10],
  ['Amazon order', 630, 0, 12], ['Swiggy dinner', 740, 0, 13], ['Phone recharge', 399, 1, 14],
  ['Saturday groceries', 1245, 0, 16], ['Auto to the station', 225, 1, 17], ['Netflix subscription', 499, 2, 19],
  ['Lunch with Neha', 450, 1, 20], ['Bookshop', 730, 2, 21], ['Coffee and croissant', 380, 3, 23],
  ['Petrol', 850, 1, 24], ['Vegetables from the market', 362, 3, 25],
];

export function demoSnapshot(date = today()): Snapshot {
  const month = date.slice(0, 7);
  const todayNumber = Number(date.slice(8));
  const expenses: Expense[] = samples.map(([purpose, amount, bankIndex, sampleDay], index) => {
    const bank = demoBanks[bankIndex];
    const day = Math.max(1, Math.round(sampleDay * todayNumber / 25));
    const expense_date = month + '-' + String(day).padStart(2, '0');
    return {
      id: 'e0000000-0000-4000-8000-' + String(index + 1).padStart(12, '0'),
      amount, purpose, bank_id: bank.id, bank_account_ref: bank.id, bank_name: bank.name, bank_last_four: bank.last_four,
      bank_color: bank.color, category: purpose === 'Bookshop' || purpose === 'New running shoes' ? 'Shopping' :
        purpose === 'Vegetables from the market' ? 'Food' : purpose === 'Phone recharge' ? 'Bills' :
          purpose === 'Metro recharge' ? 'Travel' : guessCategory(purpose),
      expense_date, created_at: expense_date + 'T' + String(index).padStart(2, '0') + ':00:00Z', source: 'web',
    };
  });
  return { profile: { full_name: 'Shubham', email: 'demo@example.com', monthly_budget: 18000 }, banks: demoBanks, expenses: expenses.reverse() };
}
