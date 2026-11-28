CREATE TABLE public.contact_submissions (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  name TEXT NOT NULL,
  phone TEXT NOT NULL,
  email TEXT NOT NULL,
  subject TEXT,
  message TEXT,
  language TEXT NOT NULL DEFAULT 'he' CHECK (language IN ('he', 'en')),
  formspree_status TEXT NOT NULL DEFAULT 'pending' CHECK (formspree_status IN ('pending', 'delivered', 'failed')),
  formspree_error TEXT
);

GRANT ALL ON public.contact_submissions TO service_role;

ALTER TABLE public.contact_submissions ENABLE ROW LEVEL SECURITY;

CREATE INDEX contact_submissions_created_at_idx ON public.contact_submissions (created_at DESC);