/* eslint-disable */
import { MSGraphClientV3 } from '@microsoft/sp-http';
import { IUser } from './IUser';

export class GraphService {
  private graphClient: MSGraphClientV3;

  constructor(graphClient: MSGraphClientV3) {
    this.graphClient = graphClient;
  }

  public async getUsers(): Promise<IUser[]> {
    try {
      const response = await this.graphClient
        .api('/users')
        .version('v1.0')
        .select('id,displayName,givenName,surname,jobTitle,mail,mobilePhone,businessPhones,officeLocation,userPrincipalName,userType,department,companyName,city,state,country,streetAddress,employeeType,employeeId,faxNumber')
        .expand('manager($select=id,displayName,jobTitle,mail)')
        .top(999)
        .get();

      return response.value || [];
    } catch (error) {
      console.error('Error fetching users:', error);
      return [];
    }
  }

  public async getUserPhoto(userId: string): Promise<string | null> {
    try {
      const photo = await this.graphClient
        .api(`/users/${userId}/photo/$value`)
        .version('v1.0')
        .responseType('blob' as any)
        .get();

      return new Promise((resolve) => {
        const reader = new FileReader();
        reader.onloadend = () => resolve(reader.result as string);
        reader.onerror = () => resolve(null);
        reader.readAsDataURL(photo);
      });
    } catch {
      return null;
    }
  }

  public async getUsersWithPhotos(showGuests: boolean): Promise<IUser[]> {
    const users = await this.getUsers();

    const filtered = showGuests
      ? users
      : users.filter(u => !u.userPrincipalName.includes('#EXT#') && u.displayName);

    // Add initials for avatar fallback
    const withInitials = filtered.map(u => ({
      ...u,
      initials: this.getInitials(u.displayName),
    }));

    // Fetch photos in parallel (batched to avoid throttling)
    const batchSize = 10;
    const results: IUser[] = [...withInitials];

    for (let i = 0; i < results.length; i += batchSize) {
      const batch = results.slice(i, i + batchSize);
      await Promise.all(
        batch.map(async (user, idx) => {
          const photo = await this.getUserPhoto(user.id);
          results[i + idx] = { ...user, photoUrl: photo || undefined };
        })
      );
    }

    return results;
  }

  private getInitials(name: string): string {
    if (!name) return '?';
    const parts = name.trim().split(' ');
    if (parts.length === 1) return parts[0].charAt(0).toUpperCase();
    return (parts[0].charAt(0) + parts[parts.length - 1].charAt(0)).toUpperCase();
  }
}
