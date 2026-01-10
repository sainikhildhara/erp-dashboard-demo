/**
 * Projects API Service
 * 
 * This service handles all project-related API calls including:
 * - Fetching projects list
 * - Project data transformation
 * - Error handling
 * - Bearer token authentication
 */

import { API_CONFIG, getApiUrl, apiFetch } from '@/shared/config/api';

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
  Email: string;
  CreatedDate: string;
  IsActive: boolean;
}

export interface ProjectsApiResponse {
  Header: any[];
  EditableColumns: any[];
  ValueChangeColumns: any[];
  TwoFields: any[];
  status: number;
  message: string;
  data: Project[];
  TotalRecords: number;
}

/**
 * Gets authentication headers with Bearer token
 * @returns Object containing Authorization header
 */
const getAuthHeaders = (): Record<string, string> => {
  const token = localStorage.getItem('constelli_access_token');
  return token ? { Authorization: `Bearer ${token}` } : {};
};

/**
 * Fetches all projects from the API
 * @returns Promise<Project[]> - Array of active projects
 */
export const fetchProjects = async (): Promise<Project[]> => {
  try {
    const url = getApiUrl(API_CONFIG.ENDPOINTS.GET_PROJECTS);
    console.log('Fetching projects from:', url);
    
    const authHeaders = getAuthHeaders();
    console.log('Using auth headers:', authHeaders);
    
    const response = await apiFetch(url, {
      method: 'GET',
      headers: {
        'Content-Type': 'application/json',
        'Accept': 'application/json',
        ...authHeaders,
      },
    });

    if (!response.ok) {
      const errorText = await response.text();
      console.error('Projects API error:', response.status, errorText);
      
      if (response.status === 401) {
        throw new Error('Authentication failed. Please log in again.');
      } else if (response.status === 403) {
        throw new Error('Access denied. You do not have permission to view projects.');
      } else if (response.status === 404) {
        throw new Error('Projects API endpoint not found.');
      } else if (response.status >= 500) {
        throw new Error('Server error. Please try again later.');
      } else {
        throw new Error(`HTTP error! status: ${response.status}`);
      }
    }

    const data: ProjectsApiResponse = await response.json();
    console.log('Projects API response:', data);

    // Check if the API response indicates success
    if (data.status !== 0) {
      throw new Error(`API error: ${data.message}`);
    }

    // Filter only active projects and return them
    const activeProjects = data.data.filter(project => project.IsActive);
    console.log('Active projects:', activeProjects);
    
    return activeProjects;
  } catch (error) {
    console.error('Error fetching projects:', error);
    throw error;
  }
};

/**
 * Transforms project data for dropdown display
 * @param projects - Array of projects from API
 * @returns Array of project options for dropdown
 */
export const transformProjectsForDropdown = (projects: Project[]) => {
  return projects.map(project => ({
    value: project.ProjectId.toString(),
    label: `${project.ProjectName} (${project.ProjectCode})`,
    project: project
  }));
};

/**
 * Gets project by ID
 * @param projects - Array of projects
 * @param projectId - Project ID to find
 * @returns Project object or undefined
 */
export const getProjectById = (projects: Project[], projectId: string | number): Project | undefined => {
  const id = typeof projectId === 'string' ? parseInt(projectId, 10) : projectId;
  return projects.find(project => project.ProjectId === id);
};

/**
 * Gets project display name
 * @param project - Project object
 * @returns Formatted project name
 */
export const getProjectDisplayName = (project: Project): string => {
  return `${project.ProjectName} (${project.ProjectCode})`;
};
