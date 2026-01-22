import { createClient } from '@supabase/supabase-js';

// A URL do seu projeto (verifique se corresponde ao seu projeto no Supabase)
const supabaseUrl = 'https://tlzbqzysjujnacwhrkkv.supabase.co';

// ATENÇÃO: A chave anterior estava inválida.
// Vá a Project Settings > API > anon public key e cole a nova chave abaixo.
const supabaseKey = 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6InRsemJxenlzanVqbmFjd2hya2t2Iiwicm9sZSI6ImFub24iLCJpYXQiOjE3NjU3MDcxMTgsImV4cCI6MjA4MTI4MzExOH0.69ilhsUXCkOVg6YDljfbhmrASoWzGUTCncjfuwAPIm8';

export const supabase = createClient(supabaseUrl, supabaseKey);