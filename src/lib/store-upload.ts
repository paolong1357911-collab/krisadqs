import { supabase } from '@/integrations/supabase/client';
export async function uploadStoreImage(file: File) {
  if (!['image/jpeg','image/png','image/webp','image/gif','image/avif'].includes(file.type) || file.size > 5*1024*1024) throw new Error('รูปภาพต้องเป็น JPG, PNG, WebP, GIF หรือ AVIF ขนาดไม่เกิน 5 MB');
  const path = crypto.randomUUID();
  const {error} = await supabase.storage.from('covers').upload(path,file,{contentType:file.type});
  if(error)throw error;
  return `storage://covers/${path}`;
}
export async function previewStoreImage(path: string | null) {
  if(!path?.startsWith('storage://covers/')) return path;
  const {data,error} = await supabase.storage.from('covers').createSignedUrl(path.slice('storage://covers/'.length),3600);
  if(error)throw error;return data.signedUrl;
}
