// Configuration for Supabase connection
const SUPABASE_CONFIG = {
    url: 'https://mwtpnnhdzqyakhucelfx.supabase.co',
    anonKey: 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6Im13dHBubmhkenF5YWtodWNlbGZ4Iiwicm9sZSI6ImFub24iLCJpYXQiOjE3NTM5ODA5MjgsImV4cCI6MjA2OTU1NjkyOH0.oEkmvRhZr693pEQi2jk3OLrQLAUMbfXSmsuze1jjnqI'
};

// Database table configuration
const DB_CONFIG = {
    todosTable: 'todos',
    usersTable: 'users'
};

// Export configuration for use in other modules
window.SUPABASE_CONFIG = SUPABASE_CONFIG;
window.DB_CONFIG = DB_CONFIG;