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

    // Get all todos for current user
    async getTodos() {
        if (!this.isInitialized || this.fallbackToLocalStorage) {
            return this.getLocalTodos();
        }

        try {
            const { data, error } = await this.supabase
                .from(window.DB_CONFIG.todosTable)
                .select('*')
                .order('created_at', { ascending: true });

            if (error) throw error;
            
            return data.map(todo => ({
                id: todo.id.toString(),
                text: todo.text,
                completed: todo.completed,
                createdAt: new Date(todo.created_at).toISOString()
            }));
        } catch (error) {
            console.error('Error fetching todos:', error);
            return this.getLocalTodos();
        }
    }

    // Create new todo
    async createTodo(todoData) {
        if (!this.isInitialized || this.fallbackToLocalStorage) {
            return this.createLocalTodo(todoData);
        }

        try {
            const { data, error } = await this.supabase
                .from(window.DB_CONFIG.todosTable)
                .insert([{
                    text: todoData.text,
                    completed: todoData.completed,
                    created_at: todoData.createdAt
                }])
                .select();

            if (error) throw error;
            
            const newTodo = data[0];
            return {
                id: newTodo.id.toString(),
                text: newTodo.text,
                completed: newTodo.completed,
                createdAt: new Date(newTodo.created_at).toISOString()
            };
        } catch (error) {
            console.error('Error creating todo:', error);
            return this.createLocalTodo(todoData);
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

    // Fallback methods for localStorage
    getLocalTodos() {
        const todos = localStorage.getItem('todos');
        return todos ? JSON.parse(todos) : [];
    }

    createLocalTodo(todoData) {
        const todos = this.getLocalTodos();
        const newTodo = {
            ...todoData,
            id: Date.now().toString()
        };
        todos.push(newTodo);
        localStorage.setItem('todos', JSON.stringify(todos));
        return newTodo;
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