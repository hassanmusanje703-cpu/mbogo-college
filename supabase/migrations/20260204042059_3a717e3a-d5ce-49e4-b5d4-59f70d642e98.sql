-- Create role enum
CREATE TYPE public.app_role AS ENUM ('admin', 'student');

-- Create user_roles table for secure role management
CREATE TABLE public.user_roles (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    user_id UUID REFERENCES auth.users(id) ON DELETE CASCADE NOT NULL,
    role app_role NOT NULL DEFAULT 'student',
    created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
    UNIQUE (user_id, role)
);

-- Create profiles table for student information
CREATE TABLE public.profiles (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    user_id UUID REFERENCES auth.users(id) ON DELETE CASCADE NOT NULL UNIQUE,
    full_name TEXT NOT NULL,
    email TEXT NOT NULL,
    photo_url TEXT,
    class TEXT,
    admission_number TEXT,
    created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
    updated_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now()
);

-- Create subjects table
CREATE TABLE public.subjects (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    name TEXT NOT NULL UNIQUE,
    code TEXT NOT NULL UNIQUE,
    max_marks INTEGER NOT NULL DEFAULT 100,
    created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now()
);

-- Create academic_years table
CREATE TABLE public.academic_years (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    name TEXT NOT NULL,
    start_date DATE NOT NULL,
    end_date DATE NOT NULL,
    is_current BOOLEAN NOT NULL DEFAULT false,
    created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now()
);

-- Create results table
CREATE TABLE public.results (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    student_id UUID REFERENCES public.profiles(id) ON DELETE CASCADE NOT NULL,
    academic_year_id UUID REFERENCES public.academic_years(id) ON DELETE CASCADE NOT NULL,
    term TEXT NOT NULL,
    math INTEGER CHECK (math >= 0 AND math <= 100),
    english INTEGER CHECK (english >= 0 AND english <= 100),
    biology INTEGER CHECK (biology >= 0 AND biology <= 100),
    physics INTEGER CHECK (physics >= 0 AND physics <= 100),
    chemistry INTEGER CHECK (chemistry >= 0 AND chemistry <= 100),
    physical_education INTEGER CHECK (physical_education >= 0 AND physical_education <= 100),
    ire INTEGER CHECK (ire >= 0 AND ire <= 100),
    history INTEGER CHECK (history >= 0 AND history <= 100),
    geography INTEGER CHECK (geography >= 0 AND geography <= 100),
    total INTEGER GENERATED ALWAYS AS (
        COALESCE(math, 0) + COALESCE(english, 0) + COALESCE(biology, 0) + 
        COALESCE(physics, 0) + COALESCE(chemistry, 0) + COALESCE(physical_education, 0) + 
        COALESCE(ire, 0) + COALESCE(history, 0) + COALESCE(geography, 0)
    ) STORED,
    grade TEXT GENERATED ALWAYS AS (
        CASE 
            WHEN (COALESCE(math, 0) + COALESCE(english, 0) + COALESCE(biology, 0) + 
                  COALESCE(physics, 0) + COALESCE(chemistry, 0) + COALESCE(physical_education, 0) + 
                  COALESCE(ire, 0) + COALESCE(history, 0) + COALESCE(geography, 0)) >= 720 THEN 'A'
            WHEN (COALESCE(math, 0) + COALESCE(english, 0) + COALESCE(biology, 0) + 
                  COALESCE(physics, 0) + COALESCE(chemistry, 0) + COALESCE(physical_education, 0) + 
                  COALESCE(ire, 0) + COALESCE(history, 0) + COALESCE(geography, 0)) >= 540 THEN 'B'
            WHEN (COALESCE(math, 0) + COALESCE(english, 0) + COALESCE(biology, 0) + 
                  COALESCE(physics, 0) + COALESCE(chemistry, 0) + COALESCE(physical_education, 0) + 
                  COALESCE(ire, 0) + COALESCE(history, 0) + COALESCE(geography, 0)) >= 360 THEN 'C'
            WHEN (COALESCE(math, 0) + COALESCE(english, 0) + COALESCE(biology, 0) + 
                  COALESCE(physics, 0) + COALESCE(chemistry, 0) + COALESCE(physical_education, 0) + 
                  COALESCE(ire, 0) + COALESCE(history, 0) + COALESCE(geography, 0)) >= 180 THEN 'D'
            ELSE 'E'
        END
    ) STORED,
    position INTEGER,
    uploaded_by UUID REFERENCES auth.users(id),
    created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
    updated_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
    UNIQUE(student_id, academic_year_id, term)
);

-- Create audit_logs table for tracking changes
CREATE TABLE public.audit_logs (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    user_id UUID REFERENCES auth.users(id) ON DELETE SET NULL,
    action TEXT NOT NULL,
    table_name TEXT NOT NULL,
    record_id UUID,
    old_data JSONB,
    new_data JSONB,
    created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now()
);

-- Enable RLS on all tables
ALTER TABLE public.user_roles ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.profiles ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.subjects ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.academic_years ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.results ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.audit_logs ENABLE ROW LEVEL SECURITY;

-- Create security definer function to check roles (prevents RLS recursion)
CREATE OR REPLACE FUNCTION public.has_role(_user_id UUID, _role app_role)
RETURNS BOOLEAN
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
    SELECT EXISTS (
        SELECT 1
        FROM public.user_roles
        WHERE user_id = _user_id
          AND role = _role
    )
$$;

-- Create function to get current user's profile id
CREATE OR REPLACE FUNCTION public.get_user_profile_id(_user_id UUID)
RETURNS UUID
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
    SELECT id FROM public.profiles WHERE user_id = _user_id LIMIT 1
$$;

-- RLS Policies for user_roles
CREATE POLICY "Admins can view all roles"
ON public.user_roles FOR SELECT
TO authenticated
USING (public.has_role(auth.uid(), 'admin'));

CREATE POLICY "Users can view their own role"
ON public.user_roles FOR SELECT
TO authenticated
USING (user_id = auth.uid());

CREATE POLICY "Admins can insert roles"
ON public.user_roles FOR INSERT
TO authenticated
WITH CHECK (public.has_role(auth.uid(), 'admin'));

CREATE POLICY "Admins can update roles"
ON public.user_roles FOR UPDATE
TO authenticated
USING (public.has_role(auth.uid(), 'admin'));

CREATE POLICY "Admins can delete roles"
ON public.user_roles FOR DELETE
TO authenticated
USING (public.has_role(auth.uid(), 'admin'));

-- RLS Policies for profiles
CREATE POLICY "Admins can view all profiles"
ON public.profiles FOR SELECT
TO authenticated
USING (public.has_role(auth.uid(), 'admin'));

CREATE POLICY "Users can view their own profile"
ON public.profiles FOR SELECT
TO authenticated
USING (user_id = auth.uid());

CREATE POLICY "Admins can insert profiles"
ON public.profiles FOR INSERT
TO authenticated
WITH CHECK (public.has_role(auth.uid(), 'admin'));

CREATE POLICY "Admins can update all profiles"
ON public.profiles FOR UPDATE
TO authenticated
USING (public.has_role(auth.uid(), 'admin'));

CREATE POLICY "Users can update their own profile"
ON public.profiles FOR UPDATE
TO authenticated
USING (user_id = auth.uid());

CREATE POLICY "Admins can delete profiles"
ON public.profiles FOR DELETE
TO authenticated
USING (public.has_role(auth.uid(), 'admin'));

-- RLS Policies for subjects (public read, admin write)
CREATE POLICY "Anyone can view subjects"
ON public.subjects FOR SELECT
TO authenticated
USING (true);

CREATE POLICY "Admins can manage subjects"
ON public.subjects FOR ALL
TO authenticated
USING (public.has_role(auth.uid(), 'admin'));

-- RLS Policies for academic_years (public read, admin write)
CREATE POLICY "Anyone can view academic years"
ON public.academic_years FOR SELECT
TO authenticated
USING (true);

CREATE POLICY "Admins can manage academic years"
ON public.academic_years FOR ALL
TO authenticated
USING (public.has_role(auth.uid(), 'admin'));

-- RLS Policies for results
CREATE POLICY "Admins can view all results"
ON public.results FOR SELECT
TO authenticated
USING (public.has_role(auth.uid(), 'admin'));

CREATE POLICY "Students can view their own results"
ON public.results FOR SELECT
TO authenticated
USING (student_id = public.get_user_profile_id(auth.uid()));

CREATE POLICY "Admins can insert results"
ON public.results FOR INSERT
TO authenticated
WITH CHECK (public.has_role(auth.uid(), 'admin'));

CREATE POLICY "Admins can update results"
ON public.results FOR UPDATE
TO authenticated
USING (public.has_role(auth.uid(), 'admin'));

CREATE POLICY "Admins can delete results"
ON public.results FOR DELETE
TO authenticated
USING (public.has_role(auth.uid(), 'admin'));

-- RLS Policies for audit_logs (admin only)
CREATE POLICY "Admins can view audit logs"
ON public.audit_logs FOR SELECT
TO authenticated
USING (public.has_role(auth.uid(), 'admin'));

CREATE POLICY "System can insert audit logs"
ON public.audit_logs FOR INSERT
TO authenticated
WITH CHECK (true);

-- Create trigger for updating timestamps
CREATE OR REPLACE FUNCTION public.update_updated_at_column()
RETURNS TRIGGER AS $$
BEGIN
    NEW.updated_at = now();
    RETURN NEW;
END;
$$ LANGUAGE plpgsql SET search_path = public;

CREATE TRIGGER update_profiles_updated_at
BEFORE UPDATE ON public.profiles
FOR EACH ROW
EXECUTE FUNCTION public.update_updated_at_column();

CREATE TRIGGER update_results_updated_at
BEFORE UPDATE ON public.results
FOR EACH ROW
EXECUTE FUNCTION public.update_updated_at_column();

-- Insert default subjects
INSERT INTO public.subjects (name, code, max_marks) VALUES
('Mathematics', 'MATH', 100),
('English', 'ENG', 100),
('Biology', 'BIO', 100),
('Physics', 'PHY', 100),
('Chemistry', 'CHEM', 100),
('Physical Education', 'PE', 100),
('Islamic Religious Education', 'IRE', 100),
('History', 'HIST', 100),
('Geography', 'GEO', 100);

-- Insert default academic year
INSERT INTO public.academic_years (name, start_date, end_date, is_current) VALUES
('2024-2025', '2024-09-01', '2025-07-31', true);

-- Create storage bucket for student photos
INSERT INTO storage.buckets (id, name, public) VALUES ('student-photos', 'student-photos', true);

-- Storage policies for student photos
CREATE POLICY "Anyone can view student photos"
ON storage.objects FOR SELECT
USING (bucket_id = 'student-photos');

CREATE POLICY "Admins can upload student photos"
ON storage.objects FOR INSERT
TO authenticated
WITH CHECK (bucket_id = 'student-photos' AND public.has_role(auth.uid(), 'admin'));

CREATE POLICY "Admins can update student photos"
ON storage.objects FOR UPDATE
TO authenticated
USING (bucket_id = 'student-photos' AND public.has_role(auth.uid(), 'admin'));

CREATE POLICY "Admins can delete student photos"
ON storage.objects FOR DELETE
TO authenticated
USING (bucket_id = 'student-photos' AND public.has_role(auth.uid(), 'admin'));