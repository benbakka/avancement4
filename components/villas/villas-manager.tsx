'use client';

import { useState, useEffect } from 'react';
import { useStore } from '@/lib/store';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Badge } from '@/components/ui/badge';
import { Progress } from '@/components/ui/progress';
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from '@/components/ui/dialog';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import { Label } from '@/components/ui/label';
import { 
  Plus, 
  Search, 
  Building2, 
  Edit,
  Trash2,
  Eye,
  Filter,
  Home,
  Loader2
} from 'lucide-react';
import { Villa } from '@/lib/types';
import { apiService } from '@/lib/api';
import { useToast } from '@/hooks/use-toast';

export function VillasManager() {
  const { 
    selectedProject, 
    villas, 
    templates,
    categories,
    tasks,
    addVilla, 
    updateVilla, 
    deleteVilla,
    getVillasByProject,
    setLoading,
    setTasks,
    getTasksByVilla
  } = useStore();
  
  const { toast } = useToast();
  
  const [searchTerm, setSearchTerm] = useState('');
  const [statusFilter, setStatusFilter] = useState('all');
  const [isCreateDialogOpen, setIsCreateDialogOpen] = useState(false);
  const [editingVilla, setEditingVilla] = useState<Villa | null>(null);
  const [viewingVilla, setViewingVilla] = useState<Villa | null>(null);
  const [selectedTemplate, setSelectedTemplate] = useState('');
  const [isDeleteConfirmDialogOpen, setIsDeleteConfirmDialogOpen] = useState(false);
  const [villaToDelete, setVillaToDelete] = useState<string | null>(null);
  const [formData, setFormData] = useState({
    name: '',
    type: '',
    surface: '',
    templateId: ''
  });
  
  // Ensure we're comparing string IDs consistently as per project memory
  const projectVillas = selectedProject ? getVillasByProject(selectedProject.id.toString()) : [];
  
  // Update task counts for all villas when component loads
  useEffect(() => {
    const updateAllVillaTaskCounts = async () => {
      if (!selectedProject || villas.length === 0) return;
      
      try {
        console.log('🔄 Updating task counts for all villas');
        setLoading(true);
        
        const { apiService } = await import('@/lib/api');
        
        // Process each villa in the current project
        const currentProjectVillas = selectedProject ? getVillasByProject(selectedProject.id.toString()) : [];
        for (const villa of currentProjectVillas) {
          // Get all categories for this villa
          const villaCategories = categories.filter(c => c.villaId === villa.id.toString());
          
          // Track total tasks for this villa
          let totalVillaTasks = 0;
          
          // Fetch tasks for each category
          for (const category of villaCategories) {
            try {
              const backendTasks = await apiService.getTasksByCategoryAndVilla(category.id, villa.id.toString());
              
              // Add to total count
              totalVillaTasks += backendTasks.length;
              
              if (backendTasks.length > 0) {
                // Helper function to convert backend date arrays to Date objects
                const parseBackendDate = (dateArray: any): Date => {
                  if (Array.isArray(dateArray) && dateArray.length >= 3) {
                    const [year, month, day, hour = 0, minute = 0, second = 0] = dateArray;
                    return new Date(year, month - 1, day, hour, minute, second);
                  }
                  return dateArray ? new Date(dateArray) : new Date();
                };
                
                // Convert backend tasks to frontend format
                const frontendTasks = backendTasks.map(task => ({
                  id: task.id.toString(),
                  categoryId: category.id,
                  villaId: villa.id.toString(),
                  name: task.name || '',
                  description: task.description || '',
                  teamId: task.teamId?.toString() || undefined,
                  status: (task.status?.toLowerCase() as 'pending' | 'in_progress' | 'completed' | 'delayed') || 'pending',
                  progress: task.progress || 0,
                  progressStatus: (task.progressStatus?.toLowerCase() as 'on_schedule' | 'ahead' | 'behind' | 'at_risk') || 'on_schedule',
                  startDate: parseBackendDate(task.startDate),
                  endDate: parseBackendDate(task.endDate),
                  plannedStartDate: parseBackendDate(task.plannedStartDate),
                  plannedEndDate: parseBackendDate(task.plannedEndDate),
                  amount: task.amount || 0,
                  isReceived: task.isReceived || false,
                  isPaid: task.isPaid || false,
                  photos: task.photos || [],
                  remarks: task.remarks || '',
                  createdAt: parseBackendDate(task.createdAt),
                  updatedAt: parseBackendDate(task.updatedAt)
                }));
                
                // Add tasks to store
                const currentTasks = tasks;
                
                // Remove existing tasks for this category to avoid duplicates
                const filteredTasks = currentTasks.filter(t => !(t.categoryId === category.id && t.villaId === villa.id.toString()));
                
                // Add new tasks
                setTasks([...filteredTasks, ...frontendTasks]);
              }
            } catch (error) {
              console.error(`❌ Error fetching tasks for villa ${villa.id}, category ${category.id}:`, error);
            }
          }
          
          // Update the villa's tasksCount in the store
          if (totalVillaTasks !== villa.tasksCount) {
            const updatedVilla = {
              ...villa,
              tasksCount: totalVillaTasks
            };
            updateVilla(villa.id.toString(), { tasksCount: totalVillaTasks });
            console.log(`📊 Updated villa ${villa.id} task count to ${totalVillaTasks}`);
          }
        }
      } catch (error) {
        console.error('❌ Error updating villa task counts:', error);
      } finally {
        setLoading(false);
      }
    };
    
    updateAllVillaTaskCounts();
  }, [selectedProject?.id, categories.length]);
  
  // Fetch tasks when villa details modal is opened
  useEffect(() => {
    const fetchVillaTasks = async () => {
      if (!viewingVilla) return;
      
      try {
        console.log(`🔍 Fetching tasks for villa ${viewingVilla.id} when modal opened`);
        setLoading(true);
        
        const { apiService } = await import('@/lib/api');
        
        // Get all categories for this villa
        const villaCategories = categories.filter(c => c.villaId === viewingVilla.id.toString());
        console.log(`Found ${villaCategories.length} categories for villa ${viewingVilla.id}`);
        
        // Track total tasks for this villa
        let totalVillaTasks = 0;
        
        // Fetch tasks for each category
        for (const category of villaCategories) {
          try {
            const backendTasks = await apiService.getTasksByCategoryAndVilla(category.id, viewingVilla.id.toString());
            console.log(`Retrieved ${backendTasks.length} tasks for category ${category.id}`);
            
            // Add to total count
            totalVillaTasks += backendTasks.length;
            
            if (backendTasks.length > 0) {
              // Helper function to convert backend date arrays to Date objects
              const parseBackendDate = (dateArray: any): Date => {
                if (Array.isArray(dateArray) && dateArray.length >= 3) {
                  const [year, month, day, hour = 0, minute = 0, second = 0] = dateArray;
                  return new Date(year, month - 1, day, hour, minute, second);
                }
                return dateArray ? new Date(dateArray) : new Date();
              };
              
              // Convert backend tasks to frontend format
              const frontendTasks = backendTasks.map(task => ({
                id: task.id.toString(),
                categoryId: category.id,
                villaId: viewingVilla.id.toString(),
                name: task.name || '',
                description: task.description || '',
                teamId: task.teamId?.toString() || undefined,
                status: (task.status?.toLowerCase() as 'pending' | 'in_progress' | 'completed' | 'delayed') || 'pending',
                progress: task.progress || 0,
                progressStatus: (task.progressStatus?.toLowerCase() as 'on_schedule' | 'ahead' | 'behind' | 'at_risk') || 'on_schedule',
                startDate: parseBackendDate(task.startDate),
                endDate: parseBackendDate(task.endDate),
                plannedStartDate: parseBackendDate(task.plannedStartDate),
                plannedEndDate: parseBackendDate(task.plannedEndDate),
                amount: task.amount || 0,
                isReceived: task.isReceived || false,
                isPaid: task.isPaid || false,
                photos: task.photos || [],
                remarks: task.remarks || '',
                createdAt: parseBackendDate(task.createdAt),
                updatedAt: parseBackendDate(task.updatedAt)
              }));
              
              // Add tasks to store
              const currentTasks = tasks;
              
              // Remove existing tasks for this category to avoid duplicates
              const filteredTasks = currentTasks.filter(t => !(t.categoryId === category.id && t.villaId === viewingVilla.id.toString()));
              
              // Add new tasks
              setTasks([...filteredTasks, ...frontendTasks]);
              console.log(`✅ Added ${frontendTasks.length} tasks to store for category ${category.id}`);
            }
          } catch (error) {
            console.error(`❌ Error fetching tasks for category ${category.id}:`, error);
          }
        }
        
        // Update the villa's tasksCount in the store
        if (viewingVilla) {
          updateVilla(viewingVilla.id.toString(), { tasksCount: totalVillaTasks });
          console.log(`📊 Updated villa ${viewingVilla.id} task count to ${totalVillaTasks}`);
        }
      } catch (error) {
        console.error(`❌ Error fetching villa tasks:`, error);
      } finally {
        setLoading(false);
      }
    };
    
    fetchVillaTasks();
  }, [viewingVilla, categories, setLoading, tasks, setTasks, updateVilla]);

  // Project villas are already defined above
  console.log('Selected Project:', selectedProject);
  console.log('Project ID (string):', selectedProject?.id.toString());
  console.log('Project Villas found:', projectVillas.length);
  console.log('All Villas in Store:', villas.length);
  console.log('All Villas details:', villas);
  
  // Debug each villa's projectId to see if they match the selected project
  if (selectedProject) {
    console.log('Debugging villa project associations:');
    villas.forEach(villa => {
      console.log(`Villa ${villa.id} (${villa.name}) has projectId: ${villa.projectId} | Selected project: ${selectedProject.id.toString()} | Match: ${villa.projectId === selectedProject.id.toString()}`);
    });
  }
  
  // Debug villa statuses before filtering
  console.log('Status filter value:', statusFilter);
  console.log('Villa statuses before filtering:', projectVillas.map(v => ({ id: v.id, name: v.name, status: v.status })));
  
  const filteredVillas = projectVillas.filter(villa => {
    // Ensure case-insensitive text search
    const matchesSearch = villa.name?.toLowerCase().includes(searchTerm.toLowerCase()) ||
                         villa.type?.toLowerCase().includes(searchTerm.toLowerCase());
    
    // Ensure status comparison works correctly
    const matchesStatus = statusFilter === 'all' || villa.status === statusFilter;
    
    // Debug each villa's filtering
    console.log(`Villa ${villa.id} (${villa.name}) - search match: ${matchesSearch}, status match: ${matchesStatus}`);
    
    return matchesSearch && matchesStatus;
  });

  const handleCreateVilla = async () => {
    if (!selectedProject) return;
    
    try {
      setLoading(true);
      
      // Format the data for the backend
      // The backend expects a Project object with an id, not just a projectId
      const villaData = {
        project: {
          id: parseInt(selectedProject.id) // Convert string ID to number for backend
        },
        name: formData.name,
        type: formData.type,
        surface: parseInt(formData.surface),
        progress: 0,
        status: 'NOT_STARTED', // Backend uses uppercase enum values
        categoriesCount: 0,
        tasksCount: 0
        // Backend will set lastModified automatically via @PrePersist
      };

      console.log('Sending villa data to backend:', villaData);
      
      // Call the API to create the villa
      const createdVilla = await apiService.createVilla(villaData);
      console.log('Received created villa from backend:', createdVilla);
      
      // Add the created villa to the store with proper date objects and format
      // Ensure we use the same project ID as the selected project
      console.log(`Adding villa to store with projectId: ${selectedProject.id}`);
      
      addVilla({
        id: createdVilla.id.toString(), // Convert numeric ID to string for frontend
        projectId: selectedProject.id, // Explicitly use the selected project ID
        name: createdVilla.name,
        type: createdVilla.type,
        surface: createdVilla.surface,
        progress: createdVilla.progress,
        // Convert backend enum to frontend format
        status: createdVilla.status.toLowerCase() as 'not_started' | 'in_progress' | 'completed' | 'delayed',
        categoriesCount: createdVilla.categoriesCount,
        tasksCount: createdVilla.tasksCount,
        lastModified: createdVilla.lastModified ? new Date(createdVilla.lastModified) : new Date()
      });
      
      // Apply template if selected
      if (selectedTemplate) {
        try {
          console.log('Applying template', selectedTemplate, 'to villa', createdVilla.id);
          await apiService.applyTemplateToVilla(selectedTemplate, createdVilla.id.toString());
          
          // Refresh villa data to get updated categories and tasks count
          const updatedVillas = await apiService.getVillas(selectedProject.id);
          const updatedVilla = updatedVillas.find(v => v.id.toString() === createdVilla.id.toString());
          
          if (updatedVilla) {
            // Update the villa in the store with the new data
            updateVilla(createdVilla.id.toString(), {
              categoriesCount: updatedVilla.categoriesCount,
              tasksCount: updatedVilla.tasksCount
            });
          }
          
          // Fetch the categories and tasks created from the template
          const newCategories = await apiService.getCategoriesByVillaId(createdVilla.id.toString());
          console.log(`Fetched ${newCategories.length} categories created from template`);
          
          // Add the new categories to the store
          newCategories.forEach(category => {
            console.log(`Adding category ${category.id} (${category.name}) to store`);
            // Use the store to add categories
            const { addCategory } = useStore.getState();
            addCategory(category);
            
            // Fetch and add tasks for each category
            apiService.getTasksByCategoryAndVilla(category.id, createdVilla.id.toString())
              .then(backendTasks => {
                console.log(`Adding ${backendTasks.length} tasks for category ${category.id}`);
                
                // Helper function to convert backend date arrays to Date objects
                const parseBackendDate = (dateArray: any): Date => {
                  if (Array.isArray(dateArray) && dateArray.length >= 3) {
                    // Backend returns [year, month, day, hour?, minute?, second?]
                    const [year, month, day, hour = 0, minute = 0, second = 0] = dateArray;
                    // Note: month is 1-based in backend, but Date constructor expects 0-based
                    return new Date(year, month - 1, day, hour, minute, second);
                  }
                  // Fallback for other formats or invalid data
                  return dateArray ? new Date(dateArray) : new Date();
                };
                
                // Convert backend tasks to frontend format
                const frontendTasks = backendTasks.map(task => ({
                  id: task.id.toString(),
                  categoryId: category.id,
                  villaId: createdVilla.id.toString(),
                  name: task.name || '',
                  description: task.description || '',
                  teamId: task.teamId?.toString() || undefined,
                  status: (task.status?.toLowerCase() as 'pending' | 'in_progress' | 'completed' | 'delayed') || 'pending',
                  progress: task.progress || 0,
                  progressStatus: (task.progressStatus?.toLowerCase() as 'on_schedule' | 'ahead' | 'behind' | 'at_risk') || 'on_schedule',
                  startDate: parseBackendDate(task.startDate),
                  endDate: parseBackendDate(task.endDate),
                  plannedStartDate: parseBackendDate(task.plannedStartDate),
                  plannedEndDate: parseBackendDate(task.plannedEndDate),
                  amount: task.amount || 0,
                  isReceived: task.isReceived || false,
                  isPaid: task.isPaid || false,
                  photos: task.photos || [],
                  remarks: task.remarks || '',
                  createdAt: parseBackendDate(task.createdAt),
                  updatedAt: parseBackendDate(task.updatedAt)
                }));
                
                // Add each converted task to the store
                frontendTasks.forEach(task => {
                  const { addTask } = useStore.getState();
                  addTask(task);
                });
              })
              .catch(err => console.error(`Failed to fetch tasks for category ${category.id}:`, err));
          });
          
          toast({
            title: 'Villa créée avec template',
            description: 'La villa a été créée et le template a été appliqué avec succès.',
          });
        } catch (templateError) {
          console.error('Failed to apply template:', templateError);
          toast({
            title: 'Villa créée, erreur template',
            description: 'La villa a été créée mais le template n\'a pas pu être appliqué.',
            variant: 'destructive'
          });
        }
      } else {
        toast({
          title: 'Villa créée',
          description: 'La villa a été créée avec succès.',
        });
      }
      
      setIsCreateDialogOpen(false);
      resetForm();
    } catch (error) {
      console.error('Failed to create villa:', error);
      toast({
        title: 'Erreur',
        description: 'Impossible de créer la villa.',
        variant: 'destructive'
      });
    } finally {
      setLoading(false);
    }
  };

  const handleUpdateVilla = async () => {
    if (!editingVilla) return;
    
    try {
      setLoading(true);
      
      // Format the data for the backend
      // The backend expects a Project object with an id, not just a projectId
      const villaData = {
        project: {
          id: parseInt(editingVilla.projectId) // Convert string ID to number for backend
        },
        name: formData.name,
        type: formData.type,
        surface: parseInt(formData.surface),
        progress: editingVilla.progress,
        // Convert frontend status format to backend enum format
        status: editingVilla.status.toUpperCase().replace(/-/g, '_'),
        categoriesCount: editingVilla.categoriesCount,
        tasksCount: editingVilla.tasksCount
        // Backend will set lastModified automatically via @PreUpdate
      };

      console.log('Sending villa update data to backend:', villaData);
      
      // Call the API to update the villa
      const updatedVilla = await apiService.updateVilla(editingVilla.id, villaData);
      console.log('Received updated villa from backend:', updatedVilla);
      
      // Update the villa in the store with proper date objects and format
      updateVilla(editingVilla.id, {
        id: updatedVilla.id.toString(), // Convert numeric ID to string for frontend
        projectId: editingVilla.projectId,
        name: updatedVilla.name,
        type: updatedVilla.type,
        surface: updatedVilla.surface,
        progress: updatedVilla.progress,
        // Convert backend enum to frontend format
        status: updatedVilla.status.toLowerCase() as 'not_started' | 'in_progress' | 'completed' | 'delayed',
        categoriesCount: updatedVilla.categoriesCount,
        tasksCount: updatedVilla.tasksCount,
        lastModified: updatedVilla.lastModified ? new Date(updatedVilla.lastModified) : new Date()
      });
      
      toast({
        title: 'Villa mise à jour',
        description: 'La villa a été mise à jour avec succès.',
      });
      
      setEditingVilla(null);
      resetForm();
    } catch (error) {
      console.error('Failed to update villa:', error);
      toast({
        title: 'Erreur',
        description: 'Impossible de mettre à jour la villa.',
        variant: 'destructive'
      });
    } finally {
      setLoading(false);
    }
  };

  // Function to handle villa deletion with confirmation
  const handleDeleteVilla = async (villaId: string) => {
    try {
      setLoading(true);
      console.log(`🗑️ Deleting villa with ID: ${villaId}`);
      
      // Call the API to delete the villa
      await apiService.deleteVilla(villaId);
      
      // Update the store
      deleteVilla(villaId);
      
      // Close the confirmation dialog
      setIsDeleteConfirmDialogOpen(false);
      setVillaToDelete(null);
      
      // Show success message
      toast({
        title: "Villa supprimée",
        description: "La villa a été supprimée avec succès",
      });
      
    } catch (error) {
      console.error('Failed to delete villa:', error);
      toast({
        title: "Erreur",
        description: "Impossible de supprimer la villa",
        variant: "destructive",
      });
    } finally {
      setLoading(false);
    }
  };
  
  // Function to open delete confirmation dialog
  const openDeleteConfirmDialog = (villaId: string) => {
    setVillaToDelete(villaId);
    setIsDeleteConfirmDialogOpen(true);
  };
  
  const resetForm = () => {
    setFormData({
      name: '',
      type: '',
      surface: '',
      templateId: ''
    });
    setSelectedTemplate('');
  };
  
  // Function to open the edit dialog
  const openEditDialog = (villa: Villa) => {
    setEditingVilla(villa);
    setFormData({
      name: villa.name,
      type: villa.type || '',
      surface: villa.surface?.toString() || '',
      templateId: ''
    });
  };
  
  const getStatusColor = (status: string) => {
    switch (status) {
      case 'completed': return 'bg-green-100 text-green-800';
      case 'in_progress': return 'bg-blue-100 text-blue-800';
      case 'delayed': return 'bg-red-100 text-red-800';
      case 'not_started': return 'bg-gray-100 text-gray-800';
      default: return 'bg-gray-100 text-gray-800';
    }
  };

  const getStatusText = (status: string) => {
    switch (status) {
      case 'completed': return 'Terminée';
      case 'in_progress': return 'En cours';
      case 'delayed': return 'En retard';
      case 'not_started': return 'Non démarrée';
      default: return status;
    }
  };

  if (!selectedProject) {
    return (
      <Card>
        <CardContent className="flex flex-col items-center justify-center py-12">
          <Building2 className="h-12 w-12 text-gray-400 mb-4" />
          <h3 className="text-lg font-semibold text-gray-900 mb-2">Aucun projet sélectionné</h3>
          <p className="text-gray-600 text-center">
            Sélectionnez un projet dans la barre de navigation pour gérer ses villas.
          </p>
        </CardContent>
      </Card>
    );
  }

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-3xl font-bold text-gray-900">Gestion des Villas</h1>
          <p className="text-gray-600 mt-1">
            Projet: <span className="font-semibold">{selectedProject.name}</span>
          </p>
        </div>
        
        <Dialog open={isCreateDialogOpen} onOpenChange={setIsCreateDialogOpen}>
          <DialogTrigger asChild>
            <Button className="gap-2">
              <Plus className="h-4 w-4" />
              Nouvelle Villa
            </Button>
          </DialogTrigger>
          <DialogContent className="max-w-md">
            <DialogHeader>
              <DialogTitle>Créer une nouvelle villa</DialogTitle>
            </DialogHeader>
            <div className="space-y-4">
              <div>
                <Label htmlFor="name">Nom de la villa</Label>
                <Input
                  id="name"
                  value={formData.name}
                  onChange={(e) => setFormData({ ...formData, name: e.target.value })}
                  placeholder="Ex: Villa A1"
                />
              </div>
              <div>
                <Label htmlFor="type">Type</Label>
                <Input
                  id="type"
                  value={formData.type}
                  onChange={(e) => setFormData({ ...formData, type: e.target.value })}
                  placeholder="Ex: Villa Type A"
                />
              </div>
              <div>
                <Label htmlFor="surface">Surface (m²)</Label>
                <Input
                  id="surface"
                  type="number"
                  value={formData.surface}
                  onChange={(e) => setFormData({ ...formData, surface: e.target.value })}
                  placeholder="Ex: 250"
                />
              </div>
              <div>
                <Label htmlFor="template">Template (optionnel)</Label>
                <Select value={selectedTemplate} onValueChange={setSelectedTemplate}>
                  <SelectTrigger>
                    <SelectValue placeholder="Choisir un template" />
                  </SelectTrigger>
                  <SelectContent>
                    {templates.map((template) => (
                      <SelectItem key={`template-${template.id}`} value={template.id}>
                        {template.name}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
              <div className="flex justify-end space-x-2">
                <Button variant="outline" onClick={() => setIsCreateDialogOpen(false)}>
                  Annuler
                </Button>
                <Button onClick={handleCreateVilla}>
                  Créer
                </Button>
              </div>
            </div>
          </DialogContent>
        </Dialog>
      </div>

      {/* Filters */}
      <div className="flex space-x-4">
        <div className="relative flex-1">
          <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 h-4 w-4 text-gray-400" />
          <Input
            placeholder="Rechercher une villa..."
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            className="pl-10"
          />
        </div>
        <Select value={statusFilter} onValueChange={setStatusFilter}>
          <SelectTrigger className="w-48">
            <Filter className="h-4 w-4 mr-2" />
            <SelectValue />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="all">Tous les statuts</SelectItem>
            <SelectItem value="not_started">Non démarrée</SelectItem>
            <SelectItem value="in_progress">En cours</SelectItem>
            <SelectItem value="completed">Terminée</SelectItem>
            <SelectItem value="delayed">En retard</SelectItem>
          </SelectContent>
        </Select>
      </div>

      {/* Stats */}
      <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
        <Card>
          <CardContent className="pt-6">
            <div className="text-center">
              <div className="text-2xl font-bold text-blue-600">{projectVillas.length}</div>
              <div className="text-sm text-gray-600">Total villas</div>
            </div>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="pt-6">
            <div className="text-center">
              <div className="text-2xl font-bold text-green-600">
                {projectVillas.filter(v => v.status === 'completed').length}
              </div>
              <div className="text-sm text-gray-600">Terminées</div>
            </div>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="pt-6">
            <div className="text-center">
              {/* Debug status values rendered outside JSX */}
              <div className="text-2xl font-bold text-blue-600">
                {projectVillas.filter(v => v.status === 'in_progress').length}
              </div>
              <div className="text-sm text-gray-600">En cours</div>
            </div>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="pt-6">
            <div className="text-center">
              <div className="text-2xl font-bold text-red-600">
                {projectVillas.filter(v => v.status === 'delayed').length}
              </div>
              <div className="text-sm text-gray-600">En retard</div>
            </div>
          </CardContent>
        </Card>
      </div>

      {/* Villas Grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
        {filteredVillas.map((villa) => (
          <Card key={`villa-${villa.id}`} className="hover:shadow-lg transition-shadow">
            <CardHeader>
              <div className="flex items-center justify-between">
                <CardTitle className="text-lg flex items-center">
                  <Home className="h-5 w-5 mr-2" />
                  {villa.name}
                </CardTitle>
                <Badge className={getStatusColor(villa.status)}>
                  {getStatusText(villa.status)}
                </Badge>
              </div>
              <div className="text-sm text-gray-600">
                {villa.type} • {villa.surface}m²
              </div>
            </CardHeader>
            <CardContent>
              <div className="space-y-4">
                <div>
                  <div className="flex justify-between text-sm mb-2">
                    <span>Avancement</span>
                    <span>{villa.progress}%</span>
                  </div>
                  <Progress value={villa.progress} className="h-2" />
                </div>
                
                <div className="grid grid-cols-2 gap-4 text-sm">
                  <div>
                    <span className="text-gray-600">Catégories:</span>
                    <div className="font-semibold">{villa.categoriesCount}</div>
                  </div>
                  <div>
                    <span className="text-gray-600">Tâches:</span>
                    <div className="font-semibold">{villa.tasksCount}</div>
                  </div>
                </div>

                <div className="text-xs text-gray-500">
                  Modifié le {villa.lastModified.toLocaleDateString()}
                </div>

                <div className="flex space-x-2">
                  <Button 
                    variant="outline" 
                    size="sm" 
                    className="flex-1"
                    onClick={() => setViewingVilla(villa)}
                  >
                    <Eye className="h-4 w-4 mr-2" />
                    Voir
                  </Button>
                  <Button 
                    variant="outline" 
                    size="sm"
                    onClick={() => openEditDialog(villa)}
                  >
                    <Edit className="h-4 w-4" />
                  </Button>
                  <Button 
                    variant="outline" 
                    size="sm"
                    onClick={() => openDeleteConfirmDialog(villa.id)}
                  >
                    <Trash2 className="h-4 w-4" />
                  </Button>
                </div>
              </div>
            </CardContent>
          </Card>
        ))}
      </div>

      {filteredVillas.length === 0 && (
        <Card>
          <CardContent className="flex flex-col items-center justify-center py-12">
            <Home className="h-12 w-12 text-gray-400 mb-4" />
            <h3 className="text-lg font-semibold text-gray-900 mb-2">Aucune villa trouvée</h3>
            <p className="text-gray-600 text-center mb-4">
              {searchTerm || statusFilter !== 'all' 
                ? 'Aucune villa ne correspond à vos critères de recherche.' 
                : 'Commencez par créer votre première villa.'}
            </p>
            {!searchTerm && statusFilter === 'all' && (
              <Button onClick={() => setIsCreateDialogOpen(true)}>
                <Plus className="h-4 w-4 mr-2" />
                Créer une villa
              </Button>
            )}
          </CardContent>
        </Card>
      )}

      {/* Edit Dialog */}
      <Dialog open={!!editingVilla} onOpenChange={() => setEditingVilla(null)}>
        <DialogContent className="max-w-md">
          <DialogHeader>
            <DialogTitle>Modifier la villa</DialogTitle>
          </DialogHeader>
          <div className="space-y-4">
            <div>
              <Label htmlFor="edit-name">Nom de la villa</Label>
              <Input
                id="edit-name"
                value={formData.name}
                onChange={(e) => setFormData({ ...formData, name: e.target.value })}
              />
            </div>
            <div>
              <Label htmlFor="edit-type">Type</Label>
              <Input
                id="edit-type"
                value={formData.type}
                onChange={(e) => setFormData({ ...formData, type: e.target.value })}
              />
            </div>
            <div>
              <Label htmlFor="edit-surface">Surface (m²)</Label>
              <Input
                id="edit-surface"
                type="number"
                value={formData.surface}
                onChange={(e) => setFormData({ ...formData, surface: e.target.value })}
              />
            </div>
            <div className="flex justify-end space-x-2">
              <Button variant="outline" onClick={() => setEditingVilla(null)}>
                Annuler
              </Button>
              <Button onClick={handleUpdateVilla}>
                Sauvegarder
              </Button>
            </div>
          </div>
        </DialogContent>
      </Dialog>

      {/* Delete confirmation dialog */}
      <Dialog open={isDeleteConfirmDialogOpen} onOpenChange={setIsDeleteConfirmDialogOpen}>
        <DialogContent className="sm:max-w-md">
          <DialogHeader>
            <DialogTitle>Confirmer la suppression</DialogTitle>
          </DialogHeader>
          <div className="py-4">
            <p>Êtes-vous sûr de vouloir supprimer cette villa ? Cette action est irréversible.</p>
          </div>
          <div className="flex justify-end gap-3">
            <Button 
              variant="outline" 
              onClick={() => setIsDeleteConfirmDialogOpen(false)}
            >
              Annuler
            </Button>
            <Button 
              variant="destructive"
              onClick={() => villaToDelete && handleDeleteVilla(villaToDelete)}
              disabled={!villaToDelete}
            >
              Supprimer
            </Button>
          </div>
        </DialogContent>
      </Dialog>

      {/* View Villa Dialog */}
      <Dialog open={!!viewingVilla} onOpenChange={(open) => !open && setViewingVilla(null)}>
        <DialogContent className="max-w-4xl max-h-[80vh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle className="flex items-center">
              <Home className="h-5 w-5 mr-2" />
              Détails de la villa: {viewingVilla?.name}
            </DialogTitle>
          </DialogHeader>
          {viewingVilla && (
            <div className="space-y-6">
              {/* Villa Info */}
              <Card>
                <CardHeader>
                  <CardTitle>Informations générales</CardTitle>
                </CardHeader>
                <CardContent>
                  <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
                    <div>
                      <Label className="text-sm font-medium text-gray-600">Type</Label>
                      <p className="text-lg font-semibold">{viewingVilla.type}</p>
                    </div>
                    <div>
                      <Label className="text-sm font-medium text-gray-600">Surface</Label>
                      <p className="text-lg font-semibold">{viewingVilla.surface}m²</p>
                    </div>
                    <div>
                      <Label className="text-sm font-medium text-gray-600">Statut</Label>
                      <Badge className={getStatusColor(viewingVilla.status)}>
                        {getStatusText(viewingVilla.status)}
                      </Badge>
                    </div>
                    <div>
                      <Label className="text-sm font-medium text-gray-600">Avancement</Label>
                      <div className="space-y-1">
                        <p className="text-lg font-semibold">{viewingVilla.progress}%</p>
                        <Progress value={viewingVilla.progress} className="h-2" />
                      </div>
                    </div>
                  </div>
                </CardContent>
              </Card>

              {/* Villa Categories */}
              <Card>
                <CardHeader>
                  <CardTitle>Catégories</CardTitle>
                </CardHeader>
                <CardContent>
                  <div className="space-y-3">
                    {categories.filter(c => c.villaId === viewingVilla.id).length === 0 ? (
                      <p className="text-gray-500 text-center py-8">Aucune catégorie définie</p>
                    ) : (
                      categories.filter(c => c.villaId === viewingVilla.id).map((category) => (
                        <div key={`category-${category.id}`} className="border rounded-lg p-4">
                          <div className="flex items-center justify-between mb-2">
                            <h4 className="font-medium">{category.name}</h4>
                            <Badge variant="outline">
                              {category.progress}%
                            </Badge>
                          </div>
                          <div className="grid grid-cols-2 md:grid-cols-3 gap-4 text-sm">
                            <div>
                              <span className="text-gray-600">Début:</span>
                              <p className="font-medium">{category.startDate.toLocaleDateString()}</p>
                            </div>
                            <div>
                              <span className="text-gray-600">Fin:</span>
                              <p className="font-medium">{category.endDate.toLocaleDateString()}</p>
                            </div>
                            <div>
                              <span className="text-gray-600">Tâches:</span>
                              <p className="font-medium">{category.completedTasks}/{category.tasksCount}</p>
                            </div>
                          </div>
                          <Progress value={category.progress} className="h-2 mt-2" />
                          
                          {/* Task List for this category */}
                          <div className="mt-3">
                            {(() => {
                              const categoryTasks = tasks.filter(t => t.categoryId === category.id && t.villaId === viewingVilla.id);
                              if (categoryTasks.length === 0) {
                                return (
                                  <p className="text-gray-500 text-sm italic">Aucune tâche trouvée pour cette catégorie</p>
                                );
                              }
                              return (
                                <div className="space-y-2">
                                  <h5 className="text-sm font-medium text-gray-700">Tâches:</h5>
                                  {categoryTasks.map((task) => (
                                    <div key={`task-${task.id}`} className="bg-gray-50 rounded p-3 text-sm">
                                      <div className="flex items-center justify-between mb-1">
                                        <span className="font-medium">{task.name}</span>
                                        <Badge 
                                          variant={task.status === 'completed' ? 'default' : task.status === 'in_progress' ? 'secondary' : 'outline'}
                                          className="text-xs"
                                        >
                                          {task.status === 'completed' ? 'Terminée' : 
                                           task.status === 'in_progress' ? 'En cours' : 
                                           task.status === 'delayed' ? 'En retard' : 'En attente'}
                                        </Badge>
                                      </div>
                                      {task.description && (
                                        <p className="text-gray-600 text-xs mb-2">{task.description}</p>
                                      )}
                                      <div className="flex items-center justify-between text-xs text-gray-500">
                                        <span>Progression: {task.progress}%</span>
                                        <span>{(task.amount || 0) > 0 ? `${task.amount || 0}€` : ''}</span>
                                      </div>
                                      {task.progress > 0 && (
                                        <Progress value={task.progress} className="h-1 mt-1" />
                                      )}
                                    </div>
                                  ))}
                                </div>
                              );
                            })()}
                          </div>
                        </div>
                      ))
                    )}
                  </div>
                </CardContent>
              </Card>

              {/* Villa Tasks Summary */}
              <Card>
                <CardHeader>
                  <CardTitle>Résumé des tâches</CardTitle>
                </CardHeader>
                <CardContent>
                  <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
                    <div className="text-center p-3 bg-blue-50 rounded-lg">
                      <div className="text-2xl font-bold text-blue-600">{viewingVilla.tasksCount}</div>
                      <div className="text-sm text-blue-600">Total tâches</div>
                    </div>
                    <div className="text-center p-3 bg-green-50 rounded-lg">
                      <div className="text-2xl font-bold text-green-600">
                        {tasks.filter(t => t.villaId === viewingVilla.id && t.status === 'completed').length}
                      </div>
                      <div className="text-sm text-green-600">Terminées</div>
                    </div>
                    <div className="text-center p-3 bg-orange-50 rounded-lg">
                      <div className="text-2xl font-bold text-orange-600">
                        {tasks.filter(t => t.villaId === viewingVilla.id && t.status === 'in_progress').length}
                      </div>
                      <div className="text-sm text-orange-600">En cours</div>
                    </div>
                    <div className="text-center p-3 bg-red-50 rounded-lg">
                      <div className="text-2xl font-bold text-red-600">
                        {tasks.filter(t => t.villaId === viewingVilla.id && t.status === 'delayed').length}
                      </div>
                      <div className="text-sm text-red-600">En retard</div>
                    </div>
                  </div>
                </CardContent>
              </Card>
            </div>
          )}
        </DialogContent>
      </Dialog>
    </div>
  );
}