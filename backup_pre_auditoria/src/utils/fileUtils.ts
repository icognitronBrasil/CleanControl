export async function shareOrSaveFile(blob: Blob, filename: string, title?: string, text?: string) {
 // Força o download nativo, ignorando o navigator.share por requisição do cliente.

 // Fallback to traditional download
 const url = URL.createObjectURL(blob);
 const a = document.createElement('a');
 a.href = url;
 a.download = filename;
 document.body.appendChild(a);
 a.click();
 document.body.removeChild(a);
 setTimeout(() => URL.revokeObjectURL(url), 100);
 return false;
}
