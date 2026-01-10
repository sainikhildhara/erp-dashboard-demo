import { getApiUrl, API_CONFIG } from '@/shared/config/api';
import { AuthService } from '@/features/auth/services/auth';

export interface Project {
  ProjectId: number;
  ProjectName: string;
  ProjectCode: string;
  ProjectType: string;
  ProjectBudget: number;
  Address: string;
  ContactPerson: string;
  Phone: string;
  Company: string;
  CreatedDate: string;
  IsActive: boolean;
}

export interface ProjectsResponse {
  Header: any[];
  EditableColumns: any[];
  ValueChangeColumns: any[];
  TwoFields: any[];
  status: number;
  message: string;
  data: Project[];
  TotalRecords: number;
}

export class ProjectsService {
  static async getProjects(): Promise<ProjectsResponse> {
    try {
      const url = getApiUrl('/api/GetProjects');
      const response = await fetch(url, {
        method: 'GET',
        headers: {
          'Content-Type': 'application/json',
          ...API_CONFIG.headers,
          ...AuthService.getAuthHeaders(),
        },
      });

      if (!response.ok) {
        throw new Error(`HTTP error! status: ${response.status}`);
      }

      const result: ProjectsResponse = await response.json();
      console.log("API Response:", result);
      
      if (result.status === 0 && result.data) {
        return result;
      } else {
        console.error('API returned error:', result.message);
        return { Header: [], EditableColumns: [], ValueChangeColumns: [], TwoFields: [], status: -1, message: "Error", data: [], TotalRecords: 0 };
      }
    } catch (error) {
      console.error('Error fetching projects:', error);
      return { Header: [], EditableColumns: [], ValueChangeColumns: [], TwoFields: [], status: -1, message: "Error", data: [], TotalRecords: 0 };
    }
  }
}
