class TodoApp {
    constructor() {
        this.todos = [];
        this.filter = 'all';
        this.db = new DatabaseService();
        this.messageHandler = new MessageHandler();
        this.isLoading = false;
        this.context = {};
        this.init();
    }

    async init() {
        this.showLoading(true);
        
        // Set up message handling
        this.setupMessageHandling();
        
        // Initialize database connection
        const dbConnected = await this.db.init();
        
        if (dbConnected) {
            console.log('Connected to cloud database');
            this.updateConnectionStatus('connected', 'Connected to cloud database');
            // Optionally sync local data to cloud on first connection
            await this.syncLocalDataIfNeeded();
        } else {
            console.log('Using local storage fallback');
            this.updateConnectionStatus('disconnected', 'Using local storage');
        }
        
        // Load todos from database or localStorage
        await this.loadTodos();
        
        this.bindEvents();
        this.render();
        this.showLoading(false);

        // Send analytics for app load
        this.messageHandler.sendAnalytics('app_loaded', {
            dbConnected,
            isEmbedded: this.messageHandler.context.isEmbedded
        });
    }

    setupMessageHandling() {
        // Listen for context changes from Salesforce
        this.messageHandler.on('context_changed', (data) => {
            this.handleContextChange(data.newContext);
        });

        // Listen for refresh requests from parent
        this.messageHandler.on('refresh_requested', () => {
            this.refreshData();
        });

        // Listen for theme changes
        this.messageHandler.on('theme_changed', (themeData) => {
            this.applyTheme(themeData);
        });

        // Store current context
        this.context = this.messageHandler.getContext();
    }

    bindEvents() {
        const addBtn = document.getElementById('add-todo-btn');
        const todoInput = document.getElementById('todo-input');
        const filterBtns = document.querySelectorAll('.filter-btn');
        const clearCompletedBtn = document.getElementById('clear-completed');

        addBtn.addEventListener('click', () => this.addTodo());
        todoInput.addEventListener('keypress', (e) => {
            if (e.key === 'Enter') this.addTodo();
        });

        filterBtns.forEach(btn => {
            btn.addEventListener('click', (e) => this.setFilter(e.target.dataset.filter));
        });

        clearCompletedBtn.addEventListener('click', () => this.clearCompleted());
    }

    async addTodo() {
        const input = document.getElementById('todo-input');
        const text = input.value.trim();
        
        if (!text || this.isLoading) return;

        this.showLoading(true);
        
        const todoData = {
            text: text,
            completed: false,
            createdAt: new Date().toISOString()
        };

        try {
            const newTodo = await this.db.createTodo(todoData, this.context);
            this.todos.push(newTodo);
            input.value = '';
            this.render();
            
            // Send analytics and state update
            this.messageHandler.sendAnalytics('todo_created', { todoId: newTodo.id });
            this.sendStateUpdate();
        } catch (error) {
            console.error('Error adding todo:', error);
            this.showError('Failed to add todo');
            this.messageHandler.sendError(error);
        } finally {
            this.showLoading(false);
        }
    }

    async toggleTodo(id) {
        if (this.isLoading) return;
        
        const todo = this.todos.find(t => t.id === id);
        if (!todo) return;

        this.showLoading(true);
        
        try {
            const updatedTodo = await this.db.updateTodo(id, { completed: !todo.completed });
            const todoIndex = this.todos.findIndex(t => t.id === id);
            if (todoIndex !== -1) {
                this.todos[todoIndex] = updatedTodo;
            }
            this.render();
        } catch (error) {
            console.error('Error toggling todo:', error);
            this.showError('Failed to update todo');
        } finally {
            this.showLoading(false);
        }
    }

    async editTodo(id, newText) {
        if (this.isLoading) return;
        
        const todo = this.todos.find(t => t.id === id);
        if (!todo || !newText.trim()) return;

        this.showLoading(true);
        
        try {
            const updatedTodo = await this.db.updateTodo(id, { text: newText.trim() });
            const todoIndex = this.todos.findIndex(t => t.id === id);
            if (todoIndex !== -1) {
                this.todos[todoIndex] = updatedTodo;
            }
            this.render();
        } catch (error) {
            console.error('Error editing todo:', error);
            this.showError('Failed to edit todo');
        } finally {
            this.showLoading(false);
        }
    }

    async deleteTodo(id) {
        if (this.isLoading) return;
        
        this.showLoading(true);
        
        try {
            await this.db.deleteTodo(id);
            this.todos = this.todos.filter(t => t.id !== id);
            this.render();
        } catch (error) {
            console.error('Error deleting todo:', error);
            this.showError('Failed to delete todo');
        } finally {
            this.showLoading(false);
        }
    }

    setFilter(filter) {
        this.filter = filter;
        
        document.querySelectorAll('.filter-btn').forEach(btn => {
            btn.classList.remove('active');
        });
        document.querySelector(`[data-filter="${filter}"]`).classList.add('active');
        
        this.render();
    }

    async clearCompleted() {
        if (this.isLoading) return;
        
        this.showLoading(true);
        
        try {
            await this.db.deleteCompletedTodos();
            this.todos = this.todos.filter(t => !t.completed);
            this.render();
        } catch (error) {
            console.error('Error clearing completed todos:', error);
            this.showError('Failed to clear completed todos');
        } finally {
            this.showLoading(false);
        }
    }

    getFilteredTodos() {
        switch (this.filter) {
            case 'active':
                return this.todos.filter(t => !t.completed);
            case 'completed':
                return this.todos.filter(t => t.completed);
            default:
                return this.todos;
        }
    }

    render() {
        const todoList = document.getElementById('todo-list');
        const todoCount = document.getElementById('todo-count');
        const filteredTodos = this.getFilteredTodos();

        todoList.innerHTML = '';

        filteredTodos.forEach(todo => {
            const li = document.createElement('li');
            li.className = 'slds-list__item todo-item';
            li.innerHTML = `
                <div class="slds-grid slds-grid_align-spread slds-grid_vertical-align-center">
                    <div class="slds-col slds-grid slds-grid_vertical-align-center">
                        <input type="checkbox" id="todo-${todo.id}" ${todo.completed ? 'checked' : ''} 
                               class="slds-checkbox" onchange="app.toggleTodo('${todo.id}')">
                        <label for="todo-${todo.id}" class="slds-checkbox__label">
                            <span class="slds-checkbox_faux"></span>
                            <span class="slds-form-element__label todo-text ${todo.completed ? 'completed' : ''}">${todo.text}</span>
                        </label>
                    </div>
                    <div class="slds-col slds-no-flex">
                        <button class="slds-button slds-button_icon slds-button_icon-small edit-btn" 
                                onclick="app.startEdit('${todo.id}')" title="Edit">
                            <svg class="slds-button__icon" viewBox="0 0 24 24" fill="currentColor">
                                <path d="M3 17.25V21h3.75L17.81 9.94l-3.75-3.75L3 17.25zM20.71 7.04c.39-.39.39-1.02 0-1.41l-2.34-2.34c-.39-.39-1.02-.39-1.41 0l-1.83 1.83 3.75 3.75 1.83-1.83z"/>
                            </svg>
                        </button>
                        <button class="slds-button slds-button_icon slds-button_icon-small slds-button_destructive" 
                                onclick="app.deleteTodo('${todo.id}')" title="Delete">
                            <svg class="slds-button__icon" viewBox="0 0 24 24" fill="currentColor">
                                <path d="M6 19c0 1.1.9 2 2 2h8c1.1 0 2-.9 2-2V7H6v12zM19 4h-3.5l-1-1h-5l-1 1H5v2h14V4z"/>
                            </svg>
                        </button>
                    </div>
                </div>
            `;
            todoList.appendChild(li);
        });

        const activeCount = this.todos.filter(t => !t.completed).length;
        todoCount.textContent = `${activeCount} ${activeCount === 1 ? 'item' : 'items'} remaining`;
    }

    startEdit(id) {
        const todo = this.todos.find(t => t.id === id);
        if (!todo) return;

        const todoItem = document.querySelector(`#todo-${id}`).closest('.todo-item');
        const textSpan = todoItem.querySelector('.todo-text');
        
        const input = document.createElement('input');
        input.type = 'text';
        input.className = 'slds-input edit-input';
        input.value = todo.text;
        
        input.addEventListener('blur', () => this.finishEdit(id, input.value));
        input.addEventListener('keypress', (e) => {
            if (e.key === 'Enter') this.finishEdit(id, input.value);
            if (e.key === 'Escape') this.render();
        });

        textSpan.replaceWith(input);
        input.focus();
        input.select();
    }

    finishEdit(id, newText) {
        if (newText.trim()) {
            this.editTodo(id, newText);
        } else {
            this.render();
        }
    }

    async loadTodos() {
        try {
            this.todos = await this.db.getTodos(this.context);
        } catch (error) {
            console.error('Error loading todos:', error);
            this.todos = [];
            this.messageHandler.sendError(error);
        }
    }

    async handleContextChange(newContext) {
        console.log('Context changed, reloading todos for:', newContext);
        
        this.context = newContext;
        this.showLoading(true);
        
        try {
            await this.loadTodos();
            this.render();
            
            // Update connection status based on context
            if (newContext.companyId && newContext.userId) {
                this.updateConnectionStatus('connected', 
                    `Connected as ${newContext.userId} in company ${newContext.companyId}`);
            }
            
            this.messageHandler.sendAnalytics('context_changed', {
                companyId: newContext.companyId,
                userId: newContext.userId
            });
        } catch (error) {
            console.error('Error handling context change:', error);
            this.messageHandler.sendError(error);
        } finally {
            this.showLoading(false);
        }
    }

    async refreshData() {
        console.log('Refreshing data requested by parent');
        this.showLoading(true);
        
        try {
            await this.loadTodos();
            this.render();
            this.messageHandler.sendAnalytics('data_refreshed');
        } catch (error) {
            console.error('Error refreshing data:', error);
            this.messageHandler.sendError(error);
        } finally {
            this.showLoading(false);
        }
    }

    applyTheme(themeData) {
        console.log('Applying theme:', themeData);
        
        if (themeData.primaryColor) {
            document.documentElement.style.setProperty('--primary-color', themeData.primaryColor);
        }
        
        if (themeData.backgroundColor) {
            document.documentElement.style.setProperty('--background-color', themeData.backgroundColor);
        }
        
        if (themeData.textColor) {
            document.documentElement.style.setProperty('--text-color', themeData.textColor);
        }
    }

    sendStateUpdate() {
        const state = {
            totalTodos: this.todos.length,
            completedTodos: this.todos.filter(t => t.completed).length,
            activeTodos: this.todos.filter(t => !t.completed).length,
            currentFilter: this.filter
        };
        
        this.messageHandler.sendStateUpdate(state);
    }

    async syncLocalDataIfNeeded() {
        const localTodos = this.db.getLocalTodos();
        if (localTodos.length > 0) {
            const shouldSync = confirm(
                `Found ${localTodos.length} local todos. Sync them to the cloud? ` +
                '(This will replace any existing cloud data)'
            );
            
            if (shouldSync) {
                const success = await this.db.syncLocalToCloud();
                if (success) {
                    console.log('Local data synced to cloud successfully');
                    localStorage.removeItem('todos');
                }
            }
        }
    }

    showLoading(show) {
        this.isLoading = show;
        const container = document.querySelector('.todo-container');
        
        if (show) {
            container.style.opacity = '0.7';
            container.style.pointerEvents = 'none';
        } else {
            container.style.opacity = '1';
            container.style.pointerEvents = 'auto';
        }
    }

    showError(message) {
        const errorDiv = document.createElement('div');
        errorDiv.className = 'slds-notify slds-notify_alert slds-theme_error error-message';
        errorDiv.innerHTML = `
            <span class="slds-assistive-text">error</span>
            <h2>${message}</h2>
        `;
        
        document.querySelector('.todo-container').insertBefore(
            errorDiv, 
            document.querySelector('.todo-input-section')
        );
        
        setTimeout(() => {
            if (errorDiv.parentNode) {
                errorDiv.parentNode.removeChild(errorDiv);
            }
        }, 3000);
    }

    updateConnectionStatus(status, text) {
        const statusElement = document.getElementById('connection-status');
        const statusText = statusElement.querySelector('.status-text');
        
        statusElement.className = `connection-status ${status}`;
        statusText.textContent = text;
    }
}

const app = new TodoApp();