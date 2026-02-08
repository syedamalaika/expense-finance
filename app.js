document.addEventListener('DOMContentLoaded', () => {
    // STATE
    let transactions = JSON.parse(localStorage.getItem('transactions')) || [];
    let spendingChart, categoryChart;

    // DOM ELEMENTS
    const balanceEl = document.getElementById('total-balance');
    const incomeEl = document.getElementById('total-income');
    const expensesEl = document.getElementById('total-expenses');
    const transactionList = document.getElementById('transaction-list');
    const form = document.getElementById('transaction-form');
    const clearAllBtn = document.getElementById('clear-all');
    const searchInput = document.getElementById('txnSearch');

    // INITIALIZE
    const init = () => {
        updateUI();
        initCharts();
    };

    // UI UPDATES
    const updateUI = (filteredTransactions = null) => {
        const data = filteredTransactions || transactions;

        // 1. Render Table
        renderTransactions(data);

        // 2. Calculate Totals
        const amounts = transactions.map(t => t.type === 'income' ? t.amount : -t.amount);
        const total = amounts.reduce((acc, item) => (acc += item), 0).toFixed(2);

        const income = transactions
            .filter(t => t.type === 'income')
            .map(t => t.amount)
            .reduce((acc, item) => (acc += item), 0)
            .toFixed(2);

        const expense = transactions
            .filter(t => t.type === 'expense')
            .map(t => t.amount)
            .reduce((acc, item) => (acc += item), 0)
            .toFixed(2);

        balanceEl.innerText = `$${formatNumber(total)}`;
        incomeEl.innerText = `$${formatNumber(income)}`;
        expensesEl.innerText = `$${formatNumber(expense)}`;

        // 3. Persist
        localStorage.setItem('transactions', JSON.stringify(transactions));

        // 4. Update Charts if they exist
        if (spendingChart) updateCharts();
    };

    const renderTransactions = (data) => {
        transactionList.innerHTML = '';

        if (data.length === 0) {
            transactionList.innerHTML = '<tr><td colspan="5" class="text-center py-5 text-muted">No transactions found</td></tr>';
            return;
        }

        data.slice().reverse().forEach(txn => {
            const row = document.createElement('tr');
            row.innerHTML = `
                <td class="ps-4">
                    <div class="fw-bold">${txn.desc}</div>
                </td>
                <td><span class="category-tag">${txn.category}</span></td>
                <td><small class="text-muted">${txn.date}</small></td>
                <td class="transaction-type-${txn.type}">
                    ${txn.type === 'income' ? '+' : '-'}$${formatNumber(txn.amount)}
                </td>
                <td class="text-end pe-4">
                    <button class="btn btn-sm btn-outline-danger border-0 rounded-circle delete-btn" data-id="${txn.id}">
                        <i class="bi bi-trash"></i>
                    </button>
                </td>
            `;
            transactionList.appendChild(row);
        });

        // Add Delete Event
        document.querySelectorAll('.delete-btn').forEach(btn => {
            btn.addEventListener('click', (e) => {
                const id = e.currentTarget.getAttribute('data-id');
                removeTransaction(id);
            });
        });
    };

    // LOGIC
    const addTransaction = (e) => {
        e.preventDefault();

        const desc = document.getElementById('desc').value;
        const amount = parseFloat(document.getElementById('amount').value);
        const type = document.getElementById('type').value;
        const category = document.getElementById('category').value;

        if (desc.trim() === '' || isNaN(amount)) {
            alert('Please fill in both description and amount.');
            return;
        }

        const newTransaction = {
            id: Math.floor(Math.random() * 1000000),
            desc,
            amount,
            type,
            category,
            date: new Date().toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' })
        };

        transactions.push(newTransaction);

        // Reset and Close Modal
        form.reset();
        const modal = bootstrap.Modal.getInstance(document.getElementById('addTransactionModal'));
        modal.hide();

        updateUI();
    };

    const removeTransaction = (id) => {
        transactions = transactions.filter(t => t.id != id);
        updateUI();
    };

    const clearAll = () => {
        if (confirm('Are you sure you want to clear your entire history? This cannot be undone.')) {
            transactions = [];
            updateUI();
        }
    };

    const searchTransactions = (e) => {
        const term = e.target.value.toLowerCase();
        const filtered = transactions.filter(t =>
            t.desc.toLowerCase().includes(term) ||
            t.category.toLowerCase().includes(term)
        );
        updateUI(filtered);
    };

    // CHARTS
    const initCharts = () => {
        const spendingCtx = document.getElementById('spendingChart').getContext('2d');
        const categoryCtx = document.getElementById('categoryChart').getContext('2d');

        spendingChart = new Chart(spendingCtx, {
            type: 'line',
            data: {
                labels: ['Week 1', 'Week 2', 'Week 3', 'Week 4'],
                datasets: [
                    {
                        label: 'Income',
                        data: [0, 0, 0, 0],
                        borderColor: '#10b981',
                        tension: 0.4,
                        fill: true,
                        backgroundColor: 'rgba(16, 185, 129, 0.05)'
                    },
                    {
                        label: 'Expenses',
                        data: [0, 0, 0, 0],
                        borderColor: '#f43f5e',
                        tension: 0.4,
                        fill: true,
                        backgroundColor: 'rgba(244, 63, 94, 0.05)'
                    }
                ]
            },
            options: {
                responsive: true,
                maintainAspectRatio: false,
                plugins: { legend: { position: 'bottom' } },
                scales: {
                    y: { beginAtZero: true, grid: { color: 'rgba(0,0,0,0.05)' } },
                    x: { grid: { display: false } }
                }
            }
        });

        categoryChart = new Chart(categoryCtx, {
            type: 'doughnut',
            data: {
                labels: ['Food', 'Transport', 'Entertainment', 'Shopping', 'Bills', 'Other'],
                datasets: [{
                    data: [1, 1, 1, 1, 1, 1],
                    backgroundColor: ['#f43f5e', '#6366f1', '#f59e0b', '#10b981', '#8b5cf6', '#94a3b8'],
                    borderWidth: 0
                }]
            },
            options: {
                responsive: true,
                plugins: { legend: { display: false } },
                cutout: '70%'
            }
        });

        updateCharts();
    };

    const updateCharts = () => {
        // Simple demonstration of data aggregation for charts
        // In a full app, we would group transactions by week or category properly.

        // Category Data
        const cats = ['Food', 'Transport', 'Entertainment', 'Shopping', 'Bills', 'Other'];
        const catData = cats.map(cat => {
            return transactions
                .filter(t => t.category === (cat === 'Food' ? 'Food' : cat) && t.type === 'expense')
                .reduce((acc, t) => acc + t.amount, 0);
        });

        categoryChart.data.datasets[0].data = catData.every(v => v === 0) ? [1, 1, 1, 1, 1, 1] : catData;
        categoryChart.update();

        // Income vs Expense Trend (Mock Data for visual effect based on totals)
        const totalInc = parseFloat(incomeEl.innerText.replace('$', '').replace(',', ''));
        const totalExp = parseFloat(expensesEl.innerText.replace('$', '').replace(',', ''));

        spendingChart.data.datasets[0].data = [totalInc * 0.2, totalInc * 0.5, totalInc * 0.8, totalInc];
        spendingChart.data.datasets[1].data = [totalExp * 0.3, totalExp * 0.4, totalExp * 0.7, totalExp];
        spendingChart.update();
    };

    // UTILITIES
    const formatNumber = (num) => {
        return num.toString().replace(/\B(?=(\d{3})+(?!\d))/g, ',');
    };

    // EVENT LISTENERS
    form.addEventListener('submit', addTransaction);
    clearAllBtn.addEventListener('click', clearAll);
    searchInput.addEventListener('input', searchTransactions);

    init();
});
