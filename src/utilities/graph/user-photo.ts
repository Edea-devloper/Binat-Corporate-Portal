import { MSGraphClientV3 } from '@microsoft/sp-http';

/** Returns a real Microsoft 365 profile photo; undefined means initials should remain visible. */
export async function getUserPhotoFromGraph(graphClient: MSGraphClientV3, email: string): Promise<string | undefined> {
  if (!email) return undefined;
  try {
    const photo = await graphClient
      .api(`/users/${encodeURIComponent(email)}/photo/$value`)
      .version('v1.0')
      .responseType('blob' as unknown as never)
      .get();
    return await new Promise<string | undefined>((resolve) => {
      const reader = new FileReader();
      reader.onloadend = () => resolve(reader.result as string);
      reader.onerror = () => resolve(undefined);
      reader.readAsDataURL(photo);
    });
  } catch {
    return undefined;
  }
}
