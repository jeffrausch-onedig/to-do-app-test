-- Supabase Todo App Schema
-- Run this SQL in your Supabase SQL editor to set up the database

-- Create the todos table with multi-tenant support
CREATE TABLE IF NOT EXISTS public.todos (
    id BIGSERIAL PRIMARY KEY,
    text TEXT NOT NULL,
    completed BOOLEAN DEFAULT FALSE,
    company_id TEXT,
    user_id TEXT,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- Create an updated_at trigger function
CREATE OR REPLACE FUNCTION update_updated_at_column()
RETURNS TRIGGER AS $$
BEGIN
    NEW.updated_at = NOW();
    RETURN NEW;
END;
$$ language 'plpgsql';

-- Create the trigger for updated_at
CREATE TRIGGER update_todos_updated_at 
    BEFORE UPDATE ON public.todos 
    FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();

-- Enable Row Level Security (RLS)
ALTER TABLE public.todos ENABLE ROW LEVEL SECURITY;

-- Create policies for public access (you can modify these for user-specific access later)
-- Allow all operations for now (for testing)
CREATE POLICY "Allow all operations on todos" ON public.todos
    FOR ALL 
    TO anon, authenticated
    USING (true)
    WITH CHECK (true);

-- Create indexes for better performance
CREATE INDEX IF NOT EXISTS idx_todos_created_at ON public.todos(created_at);
CREATE INDEX IF NOT EXISTS idx_todos_completed ON public.todos(completed);
CREATE INDEX IF NOT EXISTS idx_todos_company_id ON public.todos(company_id);
CREATE INDEX IF NOT EXISTS idx_todos_user_id ON public.todos(user_id);
CREATE INDEX IF NOT EXISTS idx_todos_company_user ON public.todos(company_id, user_id);

-- Insert some sample data (optional)
INSERT INTO public.todos (text, completed, company_id, user_id) VALUES 
    ('Set up Supabase database', true, 'demo_company', 'demo_user'),
    ('Configure Salesforce integration', false, 'demo_company', 'demo_user'),
    ('Deploy to production', false, 'demo_company', 'demo_user')
ON CONFLICT DO NOTHING;