document.addEventListener('DOMContentLoaded', function() {
    const travelForm = document.getElementById('travelForm');
    const travelList = document.getElementById('travelList');
    const filterLocation = document.getElementById('filterLocation');
    const filterRating = document.getElementById('filterRating');
    const expensesList = document.getElementById('expensesList');
    const itemsList = document.getElementById('itemsList');
    const addExpenseBtn = document.getElementById('addExpense');
    const addItemBtn = document.getElementById('addItem');
    const totalCostSpan = document.getElementById('totalCost');

    let travels = JSON.parse(localStorage.getItem('travels')) || [];
    let editingId = null;

    // Сохранение в localStorage
    function saveTravels() {
        localStorage.setItem('travels', JSON.stringify(travels));
    }

    // Пересчёт общей стоимости
    function updateTotalCost() {
        let total = 0;
        const expenseItems = expensesList.querySelectorAll('.expense-item');
        expenseItems.forEach(item => {
            const costInput = item.querySelector('.expense-cost');
            if (costInput && costInput.value) {
                total += parseFloat(costInput.value) || 0;
            }
        });
        totalCostSpan.textContent = total.toFixed(2);
        return total;
    }

    // Добавление расхода
    addExpenseBtn.addEventListener('click', function() {
        const expenseItem = document.createElement('div');
        expenseItem.className = 'expense-item';
        expenseItem.innerHTML = `
            <input type="text" class="expense-description" placeholder="Описание" required>
            <input type="number" class="expense-cost" placeholder="Сумма" min="0" step="0.01" required>
        `;
        expensesList.appendChild(expenseItem);
        const costInput = expenseItem.querySelector('.expense-cost');
        costInput.addEventListener('input', updateTotalCost);
    });

    // Добавление вещи
    addItemBtn.addEventListener('click', function() {
        const itemRow = document.createElement('div');
        itemRow.className = 'item-row';
        itemRow.innerHTML = `
            <input type="text" class="item-name" placeholder="Название вещи" required>
            <label>
                Понадобилось: <input type="checkbox" class="used-checkbox">
            </label>
        `;
        itemsList.appendChild(itemRow);
    });

    // Сбор данных о расходах
    function getExpensesData() {
        const expenses = [];
        const expenseItems = expensesList.querySelectorAll('.expense-item');
        expenseItems.forEach(item => {
            const description = item.querySelector('.expense-description').value;
            const cost = parseFloat(item.querySelector('.expense-cost').value) || 0;
            if (description.trim()) {
                expenses.push({ description, cost });
            }
        });
        return expenses;
    }

    // Сбор данных о вещах
    function getItemsData() {
        const items = [];
        const itemRows = itemsList.querySelectorAll('.item-row');
        itemRows.forEach(row => {
            const name = row.querySelector('.item-name').value;
            const used = row.querySelector('.used-checkbox').checked;
            if (name.trim()) {
                items.push({ name, used });
            }
        });
        return items;
    }

    // Очистка форм
    function clearForms() {
        travelForm.reset();
        expensesList.innerHTML = '';
        itemsList.innerHTML = '';
        totalCostSpan.textContent = '0.00';
    }

    // Рендеринг списка путешествий
    function renderTravels() {
        const locationFilter = filterLocation.value.toLowerCase();
        const ratingFilter = filterRating.value;

        const filteredTravels = travels.filter(travel => {
            const matchesLocation = travel.country.toLowerCase().includes(locationFilter) ||
                               travel.city.toLowerCase().includes(locationFilter);
            const matchesRating = !ratingFilter || travel.rating == ratingFilter;
            return matchesLocation && matchesRating;
        });

        if (filteredTravels.length === 0) {
            travelList.innerHTML = '<div class="empty-message">Пока нет записей о путешествиях. Добавьте первое место!</div>';
            return;
        }

        travelList.innerHTML = filteredTravels.map(travel => `
            <div class="travel-card" data-id="${travel.id}">
                <div class="card-header">
                    <span class="location">${travel.country}, ${travel.city}</span>
            <span class="date">${formatDate(travel.date)}</span>
        </div>
        <div class="trip-details">
            <div class="trip-section">
                <span class="section-title">Впечатления:</span>
                <div class="note">${travel.note || 'Без заметок'}</div>
            </div>
            <div class="trip-section">
                <span class="section-title">Расходы:</span>
                ${travel.expenses.map(exp => `<p>${exp.description}: ${exp.cost.toFixed(2)} руб.</p>`).join('')}
                <p><strong>Итого: ${travel.totalCost.toFixed(2)} руб.</strong></p>
            </div>
            <div class="trip-section">
                <span class="section-title">Список вещей:</span>
                ${travel.items.map(item => `
                    <div class="checklist-item">
                <span>${item.name}</span>
                <span>${item.used ? '✅ Понадобилось' : '❌ Не понадобилось'}</span>
            </div>`).join('')}
            </div>
            <div class="stars">★${travel.rating} из 5</div>
            <div class="actions">
                <button class="btn-edit" data-id="${travel.id}">Редактировать</button>
                <button class="btn-delete" data-id="${travel.id}">Удалить</button>
                <button class="btn-export" data-id="${travel.id}">Экспорт в HTML</button>
            </div>
        </div>
    </div>`).join('');

        // Обработчики для кнопок
        document.querySelectorAll('.btn-delete').forEach(button => {
            button.addEventListener('click', function() {
                deleteTravel(this.getAttribute('data-id'));
            });
        });

        document.querySelectorAll('.btn-edit').forEach(button => {
            button.addEventListener('click', function() {
                editTravel(this.getAttribute('data-id'));
            });
        });

        document.querySelectorAll('.btn-export').forEach(button => {
            button.addEventListener('click', function() {
                const tripId = this.getAttribute('data-id');
                const trip = travels.find(t => t.id == tripId);
                if (trip) {
                    exportTripToHTML(trip);
                }
            });
        });
    }

    function formatDate(dateString) {
        const date = new Date(dateString);
        return date.toLocaleDateString('ru-RU');
    }

    function formatDateForFilename(dateString) {
        const date = new Date(dateString);
        return `${date.getDate().toString().padStart(2, '0')}-${(date.getMonth() + 1).toString().padStart(2, '0')}-${date.getFullYear()}`;
    }

    // Обработка формы
    travelForm.addEventListener('submit', function(e) {
        e.preventDefault();

        const country = document.getElementById('country').value.trim();
        const city = document.getElementById('city').value.trim();
        const date = document.getElementById('date').value;
        const note = document.getElementById('note').value.trim();
        const rating = document.getElementById('rating').value;

        if (!country || !city || !date) {
            alert('Заполните обязательные поля: страна, город, дата');
            return;
        }

        const expenses = getExpensesData();
        const items = getItemsData();
        const totalCost = updateTotalCost();

        if (editingId) {
            // Редактирование существующей записи
            const index = travels.findIndex(t => t.id == editingId);
            if (index !== -1) {
                travels[index] = {
                    ...travels[index],
                    country,
            city,
            date,
            note,
            rating,
            expenses,
            items,
            totalCost
                };
            }
            editingId = null;
            document.querySelector('button[type="submit"]').textContent = 'Добавить поездку';
        } else {
            // Добавление новой записи
            travels.push({
                id: Date.now(),
                country,
                city,
                date,
                note,
                rating,
                expenses,
                items,
                totalCost
            });
        }

        // Сохраняем в localStorage
        saveTravels();

        // Очищаем формы
        clearForms();

        // Обновляем отображение
        renderTravels();
    });

    function deleteTravel(id) {
        travels = travels.filter(travel => travel.id != id);
        saveTravels();
        renderTravels();
    }

    function editTravel(id) {
        const travel = travels.find(t => t.id == id);
        if (!travel) return;

        editingId = id;

        document.getElementById('country').value = travel.country;
        document.getElementById('city').value = travel.city;
        document.getElementById('date').value = travel.date;
        document.getElementById('note').value = travel.note;
        document.getElementById('rating').value = travel.rating;

        // Заполняем расходы
        expensesList.innerHTML = '';
        travel.expenses.forEach(expense => {
            const expenseItem = document.createElement('div');
            expenseItem.className = 'expense-item';
            expenseItem.innerHTML = `
                <input type="text" class="expense-description" value="${expense.description}" placeholder="Описание расхода" required>
                <input type="number" class="expense-cost" value="${expense.cost}" placeholder="Стоимость" min="0" step="0.01" required>
            `;
            expensesList.appendChild(expenseItem);
            const costInput = expenseItem.querySelector('.expense-cost');
            costInput.addEventListener('input', updateTotalCost);
        });

        // Заполняем список вещей
        itemsList.innerHTML = '';
        travel.items.forEach(item => {
            const itemRow = document.createElement('div');
            itemRow.className = 'item-row';
            itemRow.innerHTML = `
                <input type="text" class="item-name" value="${item.name}" placeholder="Название вещи" required>
                <label class="checklist-item">
                    Понадобилось:
            <input type="checkbox" class="used-checkbox" ${item.used ? 'checked' : ''}>
        </label>
            `;
            itemsList.appendChild(itemRow);
        });

        updateTotalCost();
        document.querySelector('button[type="submit"]').textContent = 'Сохранить изменения';
    }

    // Функция для экспорта поездки в HTML-файл
    function exportTripToHTML(trip) {
        const htmlContent = `
<!DOCTYPE html>
<html lang="ru">
<head>
    <meta charset="UTF-8">
    <title>Поездка: ${trip.country}, ${trip.city} — ${formatDate(trip.date)}</title>
    <style>
        body { font-family: Arial, sans-serif; margin: 40px; }
        .section { margin: 20px 0; padding: 15px; border: 1px solid #ddd; border-radius: 5px; }
        .section-title { font-weight: bold; color: #34495e; }
    </style>
</head>
<body>
    <h1>Поездка: ${trip.country}, ${trip.city}</h1>
    <p><strong>Дата:</strong> ${formatDate(trip.date)}</p>

    <div class="section">
        <div class="section-title">Впечатления</div>
        <p>${trip.note || 'Без заметок'}</p>
    </div>

    <div class="section">
        <div class="section-title">Расходы</div>
        ${trip.expenses.map(exp => `<p>${exp.description}: ${exp.cost.toFixed(2)} руб.</p>`).join('')}
                <p><strong>Итого: ${trip.totalCost.toFixed(2)} руб.</strong></p>
    </div>

    <div class="section">
        <div class="section-title">Список вещей</div>
        ${trip.items.map(item => `
            <p>${item.name} — ${item.used ? '✅ Понадобилось' : '❌ Не понадобилось'}</p>`).join('')}
    </div>

    <div class="section">
        <div class="section-title">Оценка поездки</div>
        <p>★${trip.rating} из 5</p>
    </div>
</body>
</html>`;

        // Создаём ссылку для скачивания
        const blob = new Blob([htmlContent], { type: 'text/html;charset=utf-8;' });
        const url = URL.createObjectURL(blob);
        const a = document.createElement('a');
        a.href = url;
        a.download = `Поездка_${trip.country}_${trip.city}_${formatDateForFilename(trip.date)}.html`;
        document.body.appendChild(a);
        a.click();
        document.body.removeChild(a);
        URL.revokeObjectURL(url);
    }

    // Обработчики для фильтров
    filterLocation.addEventListener('input', renderTravels);
    filterRating.addEventListener('change', renderTravels);

    // Инициализация при загрузке
    renderTravels();
});
