// Database service for Supabase integration
class DatabaseService {
    constructor() {
        this.supabase = null;
        this.isInitialized = false;
        this.fallbackToLocalStorage = true;
    }

    // Initialize Supabase client
    async init() {
        try {
            if (typeof supabase === 'undefined') {
                console.warn('Supabase client not loaded, falling back to localStorage');
                return false;
            }

            this.supabase = supabase.createClient(
                window.SUPABASE_CONFIG.url,
                window.SUPABASE_CONFIG.anonKey
            );

            // Test connection
            const { data, error } = await this.supabase.from('todos').select('count').limit(1);
            
            if (error) {
                console.warn('Supabase connection failed:', error.message);
                return false;
            }

            this.isInitialized = true;
            this.fallbackToLocalStorage = false;
            console.log('Database connected successfully');
            return true;
        } catch (error) {
            console.warn('Database initialization failed:', error.message);
            return false;
        }
    }

    // Get all todos for current user/company context
    async getTodos(context = {}) {
        if (!this.isInitialized || this.fallbackToLocalStorage) {
            return this.getLocalTodos(context);
        }

        try {
            let query = this.supabase
                .from(window.DB_CONFIG.todosTable)
                .select('*');

            // Apply company filter if companyId is provided
            if (context.companyId) {
                query = query.eq('company_id', context.companyId);
            }

            // Apply user filter if userId is provided
            if (context.userId) {
                query = query.eq('user_id', context.userId);
            }

            const { data, error } = await query.order('created_at', { ascending: true });

            if (error) throw error;
            
            return data.map(todo => ({
                id: todo.id.toString(),
                text: todo.text,
                completed: todo.completed,
                createdAt: new Date(todo.created_at).toISOString(),
                companyId: todo.company_id,
                userId: todo.user_id
            }));
        } catch (error) {
            console.error('Error fetching todos:', error);
            return this.getLocalTodos(context);
        }
    }

    // Create new todo with context
    async createTodo(todoData, context = {}) {
        if (!this.isInitialized || this.fallbackToLocalStorage) {
            return this.createLocalTodo(todoData, context);
        }

        try {
            const insertData = {
                text: todoData.text,
                completed: todoData.completed,
                created_at: todoData.createdAt
            };

            // Add context fields if provided
            if (context.companyId) {
                insertData.company_id = context.companyId;
            }
            if (context.userId) {
                insertData.user_id = context.userId;
            }

            const { data, error } = await this.supabase
                .from(window.DB_CONFIG.todosTable)
                .insert([insertData])
                .select();

            if (error) throw error;
            
            const newTodo = data[0];
            return {
                id: newTodo.id.toString(),
                text: newTodo.text,
                completed: newTodo.completed,
                createdAt: new Date(newTodo.created_at).toISOString(),
                companyId: newTodo.company_id,
                userId: newTodo.user_id
            };
        } catch (error) {
            console.error('Error creating todo:', error);
            return this.createLocalTodo(todoData, context);
        }
    }

    // Update existing todo
    async updateTodo(id, updates) {
        if (!this.isInitialized || this.fallbackToLocalStorage) {
            return this.updateLocalTodo(id, updates);
        }

        try {
            const { data, error } = await this.supabase
                .from(window.DB_CONFIG.todosTable)
                .update(updates)
                .eq('id', parseInt(id))
                .select();

            if (error) throw error;
            
            const updatedTodo = data[0];
            return {
                id: updatedTodo.id.toString(),
                text: updatedTodo.text,
                completed: updatedTodo.completed,
                createdAt: new Date(updatedTodo.created_at).toISOString()
            };
        } catch (error) {
            console.error('Error updating todo:', error);
            return this.updateLocalTodo(id, updates);
        }
    }

    // Delete todo
    async deleteTodo(id) {
        if (!this.isInitialized || this.fallbackToLocalStorage) {
            return this.deleteLocalTodo(id);
        }

        try {
            const { error } = await this.supabase
                .from(window.DB_CONFIG.todosTable)
                .delete()
                .eq('id', parseInt(id));

            if (error) throw error;
            return true;
        } catch (error) {
            console.error('Error deleting todo:', error);
            return this.deleteLocalTodo(id);
        }
    }

    // Delete all completed todos
    async deleteCompletedTodos() {
        if (!this.isInitialized || this.fallbackToLocalStorage) {
            return this.deleteLocalCompletedTodos();
        }

        try {
            const { error } = await this.supabase
                .from(window.DB_CONFIG.todosTable)
                .delete()
                .eq('completed', true);

            if (error) throw error;
            return true;
        } catch (error) {
            console.error('Error deleting completed todos:', error);
            return this.deleteLocalCompletedTodos();
        }
    }

    // Fallback methods for localStorage with context support
    getLocalTodos(context = {}) {
        const storageKey = this.getLocalStorageKey(context);
        const todos = localStorage.getItem(storageKey);
        return todos ? JSON.parse(todos) : [];
    }

    createLocalTodo(todoData, context = {}) {
        const todos = this.getLocalTodos(context);
        const newTodo = {
            ...todoData,
            id: Date.now().toString(),
            companyId: context.companyId || null,
            userId: context.userId || null
        };
        todos.push(newTodo);
        const storageKey = this.getLocalStorageKey(context);
        localStorage.setItem(storageKey, JSON.stringify(todos));
        return newTodo;
    }

    getLocalStorageKey(context = {}) {
        if (context.companyId && context.userId) {
            return `todos_${context.companyId}_${context.userId}`;
        } else if (context.companyId) {
            return `todos_company_${context.companyId}`;
        } else if (context.userId) {
            return `todos_user_${context.userId}`;
        }
        return 'todos';
    }

    updateLocalTodo(id, updates) {
        const todos = this.getLocalTodos();
        const todoIndex = todos.findIndex(todo => todo.id === id);
        if (todoIndex !== -1) {
            todos[todoIndex] = { ...todos[todoIndex], ...updates };
            localStorage.setItem('todos', JSON.stringify(todos));
            return todos[todoIndex];
        }
        return null;
    }

    deleteLocalTodo(id) {
        const todos = this.getLocalTodos();
        const filteredTodos = todos.filter(todo => todo.id !== id);
        localStorage.setItem('todos', JSON.stringify(filteredTodos));
        return true;
    }

    deleteLocalCompletedTodos() {
        const todos = this.getLocalTodos();
        const activeTodos = todos.filter(todo => !todo.completed);
        localStorage.setItem('todos', JSON.stringify(activeTodos));
        return true;
    }

    // Sync local data to cloud (migration helper)
    async syncLocalToCloud() {
        if (!this.isInitialized) {
            console.log('Database not initialized, cannot sync');
            return false;
        }

        try {
            const localTodos = this.getLocalTodos();
            if (localTodos.length === 0) {
                console.log('No local todos to sync');
                return true;
            }

            // Clear existing cloud data first
            await this.supabase.from(window.DB_CONFIG.todosTable).delete().neq('id', 0);

            // Insert local todos to cloud
            const todoInserts = localTodos.map(todo => ({
                text: todo.text,
                completed: todo.completed,
                created_at: todo.createdAt
            }));

            const { error } = await this.supabase
                .from(window.DB_CONFIG.todosTable)
                .insert(todoInserts);

            if (error) throw error;

            console.log(`Synced ${localTodos.length} todos to cloud`);
            return true;
        } catch (error) {
            console.error('Error syncing to cloud:', error);
            return false;
        }
    }
}

// Export database service instance
window.DatabaseService = DatabaseService;