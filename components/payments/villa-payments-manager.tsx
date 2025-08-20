'use client';

import { useState, useEffect } from 'react';
import { useStore } from '@/lib/store';
import { apiService } from '@/lib/api';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Badge } from '@/components/ui/badge';
import { Progress } from '@/components/ui/progress';
import { Checkbox } from '@/components/ui/checkbox';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import {
  Collapsible,
  CollapsibleContent,
  CollapsibleTrigger,
} from '@/components/ui/collapsible';
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';
import { 
  DollarSign, 
  Search, 
  Building2, 
  ChevronDown,
  ChevronRight,
  CheckCircle,
  Users,
  ClipboardList,
  Receipt,
  CreditCard,
  Edit,
  Wrench,
  Calendar
} from 'lucide-react';
import { cn } from '@/lib/utils';
import { useToast } from '@/hooks/use-toast';
import { Task, Villa, Category, Team } from '@/lib/types';

export function VillaPaymentsManager() {
  const { 
    villas, 
    categories, 
    tasks, 
    teams,
    updateTask,
    getCategoriesByVilla 
  } = useStore();
  
  const { toast } = useToast();
  
  // Hierarchical state management
  const [openVillas, setOpenVillas] = useState<Set<string>>(new Set());
  const [openCategories, setOpenCategories] = useState<Set<string>>(new Set());
  const [openTasks, setOpenTasks] = useState<Set<string>>(new Set());
  
  // Payment modal state
  const [paymentModalOpen, setPaymentModalOpen] = useState(false);
  const [selectedTask, setSelectedTask] = useState<Task | null>(null);
  const [loading, setLoading] = useState(false);
  
  // Get all villas (not filtered by project)
  const allVillas: Villa[] = villas || [];
  
  // Load all tasks when component mounts
  useEffect(() => {
    const loadAllTasks = async () => {
      console.log('💰 Payment page: Loading all tasks...');
      setLoading(true);
      
      try {
        // Get all tasks without filtering by category
        const allTasks = await apiService.getTasks();
        console.log(`✅ Payment page: Loaded ${allTasks.length} tasks`);
        
        // Update the store with all tasks
        const store = useStore.getState();
        store.setTasks(allTasks);
        
      } catch (error) {
        console.error('❌ Payment page: Failed to load tasks:', error);
        toast({
          title: "Erreur",
          description: "Impossible de charger les tâches",
          variant: "destructive",
        });
      } finally {
        setLoading(false);
      }
    };
    
    // Only load if we don't have tasks in the store
    if (tasks.length === 0) {
      loadAllTasks();
    }
  }, []); // Empty dependency array - only run on mount
  
  // Toggle functions for collapsible sections
  const toggleVilla = (villaId: string) => {
    const newOpenVillas = new Set(openVillas);
    if (newOpenVillas.has(villaId)) {
      newOpenVillas.delete(villaId);
    } else {
      newOpenVillas.add(villaId);
    }
    setOpenVillas(newOpenVillas);
  };
  
  const toggleCategory = (categoryId: string) => {
    const newOpenCategories = new Set(openCategories);
    if (newOpenCategories.has(categoryId)) {
      newOpenCategories.delete(categoryId);
    } else {
      newOpenCategories.add(categoryId);
    }
    setOpenCategories(newOpenCategories);
  };
  
  const toggleTask = (taskId: string) => {
    const newOpenTasks = new Set(openTasks);
    if (newOpenTasks.has(taskId)) {
      newOpenTasks.delete(taskId);
    } else {
      newOpenTasks.add(taskId);
    }
    setOpenTasks(newOpenTasks);
  };

  // Helper functions
  const getTasksByCategory = (categoryId: string): Task[] => {
    return tasks.filter((task: Task) => task.categoryId === categoryId);
  };

  const getTeamName = (teamId: string | undefined): string => {
    if (!teamId) return 'Aucune équipe';
    const team = teams.find((t: Team) => t.id === teamId);
    return team ? team.name : 'Équipe inconnue';
  };

  // Payment handlers
  const openPaymentModal = (task: Task) => {
    setSelectedTask(task);
    setPaymentModalOpen(true);
  };

  const handleMarkAsReceived = async (taskId: string) => {
    try {
      setLoading(true);
      await apiService.updateTask(taskId, { isReceived: true });
      await updateTask(taskId, { isReceived: true });
      toast({
        title: "Succès",
        description: "Tâche marquée comme réceptionnée",
      });
    } catch (error) {
      toast({
        title: "Erreur",
        description: "Impossible de marquer la tâche comme réceptionnée",
        variant: "destructive",
      });
    } finally {
      setLoading(false);
    }
  };

  const handleMarkAsPaid = async (taskId: string) => {
    try {
      setLoading(true);
      await apiService.updateTask(taskId, { isPaid: true });
      await updateTask(taskId, { isPaid: true });
      toast({
        title: "Succès",
        description: "Tâche marquée comme payée",
      });
    } catch (error) {
      toast({
        title: "Erreur",
        description: "Impossible de marquer la tâche comme payée",
        variant: "destructive",
      });
    } finally {
      setLoading(false);
    }
  };

  const handleUpdatePayment = async () => {
    if (!selectedTask) return;
    
    try {
      setLoading(true);
      await apiService.updateTask(selectedTask.id, {
        isReceived: selectedTask.isReceived,
        isPaid: selectedTask.isPaid,
        paidAmount: selectedTask.paidAmount
      });
      await updateTask(selectedTask.id, {
        isReceived: selectedTask.isReceived,
        isPaid: selectedTask.isPaid,
        paidAmount: selectedTask.paidAmount
      });
      setPaymentModalOpen(false);
      setSelectedTask(null);
      toast({
        title: "Succès",
        description: "Paiement mis à jour avec succès",
      });
    } catch (error) {
      toast({
        title: "Erreur",
        description: "Impossible de mettre à jour le paiement",
        variant: "destructive",
      });
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-3xl font-bold tracking-tight">Gestion des Paiements</h1>
          <p className="text-muted-foreground">
            Gérez les paiements des tâches par villa et catégorie
          </p>
        </div>
      </div>

      {/* Main Content */}
      <div className="space-y-6">
        {/* Summary Card */}
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <DollarSign className="h-5 w-5" />
              Résumé des Paiements
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
              <div className="text-center">
                <div className="text-2xl font-bold text-blue-600">
                  {allVillas.length}
                </div>
                <div className="text-sm text-gray-600">Villas Total</div>
              </div>
              <div className="text-center">
                <div className="text-2xl font-bold text-orange-600">
                  {categories.length}
                </div>
                <div className="text-sm text-gray-600">Catégories</div>
              </div>
              <div className="text-center">
                <div className="text-2xl font-bold text-purple-600">
                  {tasks.length}
                </div>
                <div className="text-sm text-gray-600">Tâches Total</div>
              </div>
              <div className="text-center">
                <div className="text-2xl font-bold text-green-600">
                  {tasks.filter((task: Task) => task.isPaid).length}
                </div>
                <div className="text-sm text-gray-600">Tâches Payées</div>
              </div>
            </div>
          </CardContent>
        </Card>

        {/* Hierarchical Payment Structure */}
        <Card>
          <CardHeader>
            <CardTitle>Structure Hiérarchique des Paiements</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="space-y-4">
              {allVillas.length === 0 ? (
                <div className="text-center py-8 text-gray-500">
                  <Building2 className="h-12 w-12 mx-auto mb-4 text-gray-400" />
                  <p>Aucune villa trouvée</p>
                </div>
              ) : (
                allVillas.map((villa: Villa) => {
                  const villaCategories: Category[] = getCategoriesByVilla(villa.id);
                  const isVillaOpen = openVillas.has(villa.id);
                  
                  // Calculate villa payment stats
                  const villaTasks: Task[] = villaCategories.flatMap((cat: Category) => getTasksByCategory(cat.id));
                  const villaTotal = villaTasks.reduce((sum: number, task: Task) => sum + (task.amount || 0), 0);
                  const villaReceived = villaTasks.filter((task: Task) => task.isReceived).reduce((sum: number, task: Task) => sum + (task.amount || 0), 0);
                  const villaPaid = villaTasks.reduce((sum: number, task: Task) => sum + (task.paidAmount || 0), 0);
                  const villaProgress = villaTotal > 0 ? Math.round((villaPaid / villaTotal) * 100) : 0;

                  return (
                    <Card key={`villa-${villa.id}`} className="overflow-hidden">
                      <Collapsible open={isVillaOpen} onOpenChange={() => toggleVilla(villa.id)}>
                        <CollapsibleTrigger asChild>
                          <CardHeader className="cursor-pointer hover:bg-gray-50 transition-colors">
                            <div className="flex items-center justify-between">
                              <div className="flex items-center space-x-3">
                                {isVillaOpen ? (
                                  <ChevronDown className="h-4 w-4 text-gray-500" />
                                ) : (
                                  <ChevronRight className="h-4 w-4 text-gray-500" />
                                )}
                                <Building2 className="h-5 w-5 text-blue-600" />
                                <div>
                                  <CardTitle className="text-lg">{villa.name}</CardTitle>
                                  <p className="text-sm text-gray-600">{villa.type} • {villa.surface}m²</p>
                                </div>
                              </div>
                              <div className="flex items-center space-x-4 text-sm">
                                <div className="text-center">
                                  <div className="font-bold text-green-600">
                                    {villaReceived.toLocaleString()} DH
                                  </div>
                                  <div className="text-xs text-gray-600">Reçu</div>
                                </div>
                                <div className="text-center">
                                  <div className="font-bold text-blue-600">
                                    {villaPaid.toLocaleString()} DH
                                  </div>
                                  <div className="text-xs text-gray-600">Payé</div>
                                </div>
                                <Badge variant="outline" className="bg-orange-50 text-orange-700 border-orange-200">
                                  {villaProgress}% payé
                                </Badge>
                              </div>
                            </div>
                            <Progress value={villaProgress} className="h-2 mt-2" />
                          </CardHeader>
                        </CollapsibleTrigger>
                        <CollapsibleContent>
                          <CardContent className="pt-0">
                            <div className="space-y-3 ml-6">
                              {villaCategories.length === 0 ? (
                                <p className="text-gray-500 text-sm py-4">Aucune catégorie définie</p>
                              ) : (
                                villaCategories.map((category: Category) => {
                                  const categoryTasks: Task[] = getTasksByCategory(category.id);
                                  const isCategoryOpen = openCategories.has(category.id);
                                  
                                  // Calculate category payment stats
                                  const categoryTotal = categoryTasks.reduce((sum: number, task: Task) => sum + (task.amount || 0), 0);
                                  const categoryReceived = categoryTasks.filter((task: Task) => task.isReceived).reduce((sum: number, task: Task) => sum + (task.amount || 0), 0);
                                  const categoryPaid = categoryTasks.reduce((sum: number, task: Task) => sum + (task.paidAmount || 0), 0);
                                  const categoryProgress = categoryTotal > 0 ? Math.round((categoryPaid / categoryTotal) * 100) : 0;

                                  return (
                                    <Card key={`category-${category.id}`} className="border-l-4 border-l-orange-400">
                                      <Collapsible open={isCategoryOpen} onOpenChange={() => toggleCategory(category.id)}>
                                        <CollapsibleTrigger asChild>
                                          <CardHeader className="cursor-pointer hover:bg-gray-50 transition-colors py-3">
                                            <div className="flex items-center justify-between">
                                              <div className="flex items-center space-x-3">
                                                {isCategoryOpen ? (
                                                  <ChevronDown className="h-4 w-4 text-gray-500" />
                                                ) : (
                                                  <ChevronRight className="h-4 w-4 text-gray-500" />
                                                )}
                                                <Wrench className="h-4 w-4 text-orange-600" />
                                                <div>
                                                  <h4 className="font-medium">{category.name}</h4>
                                                  <div className="flex items-center gap-1 text-sm text-gray-600">
                                                    <Calendar size={14} />
                                                    <span>
                                                      {category.startDate.toLocaleDateString()} - {category.endDate.toLocaleDateString()}
                                                    </span>
                                                  </div>
                                                </div>
                                              </div>
                                              <div className="flex items-center space-x-2">
                                                <div className="text-center">
                                                  <div className="text-sm font-bold text-green-600">
                                                    {categoryReceived.toLocaleString()} DH
                                                  </div>
                                                  <div className="text-xs text-gray-600">Reçu</div>
                                                </div>
                                                <div className="text-center">
                                                  <div className="text-sm font-bold text-blue-600">
                                                    {categoryPaid.toLocaleString()} DH
                                                  </div>
                                                  <div className="text-xs text-gray-600">Payé</div>
                                                </div>
                                                <Badge variant="outline" className="text-xs">
                                                  {categoryTasks.filter((t: Task) => t.isPaid).length}/{categoryTasks.length}
                                                </Badge>
                                                <span className="text-sm font-medium">{categoryProgress}%</span>
                                              </div>
                                            </div>
                                            <Progress value={categoryProgress} className="h-1 mt-2" />
                                          </CardHeader>
                                        </CollapsibleTrigger>
                                        <CollapsibleContent>
                                          <CardContent className="pt-0">
                                            <div className="space-y-3 ml-6">
                                              <div className="flex justify-between items-center">
                                                <h5 className="text-sm font-medium text-gray-700">Tâches de Paiement</h5>
                                              </div>
                                              
                                              {categoryTasks.length === 0 ? (
                                                <p className="text-gray-500 text-xs py-2">Aucune tâche</p>
                                              ) : (
                                                categoryTasks.map((task: Task) => {
                                                  const isTaskOpen = openTasks.has(task.id);
                                                  const remainingBalance = (task.amount || 0) - (task.paidAmount || 0);
                                                  
                                                  return (
                                                    <Card key={`task-${task.id}`} className="border-l-4 border-l-purple-400 bg-purple-50/30">
                                                      <Collapsible open={isTaskOpen} onOpenChange={() => toggleTask(task.id)}>
                                                        <CollapsibleTrigger asChild>
                                                          <CardContent className="p-3 cursor-pointer hover:bg-purple-50 transition-colors">
                                                            <div className="flex items-center justify-between">
                                                              <div className="flex items-center space-x-2">
                                                                {isTaskOpen ? (
                                                                  <ChevronDown className="h-4 w-4 text-gray-500" />
                                                                ) : (
                                                                  <ChevronRight className="h-4 w-4 text-gray-500" />
                                                                )}
                                                                <ClipboardList className="h-4 w-4 text-purple-600" />
                                                                <div>
                                                                  <h6 className="font-medium text-sm">{task.name}</h6>
                                                                  <div className="text-xs text-gray-600">
                                                                    {getTeamName(task.teamId)} • {(task.amount || 0).toLocaleString()} DH
                                                                  </div>
                                                                </div>
                                                              </div>
                                                              <div className="flex items-center space-x-2">
                                                                {task.isReceived && (
                                                                  <Badge variant="outline" className="bg-green-50 text-green-700 border-green-200 text-xs">
                                                                    <CheckCircle className="h-3 w-3 mr-1" />
                                                                    Réceptionnée
                                                                  </Badge>
                                                                )}
                                                                {task.isPaid && (
                                                                  <Badge variant="outline" className="bg-blue-50 text-blue-700 border-blue-200 text-xs">
                                                                    <CreditCard className="h-3 w-3 mr-1" />
                                                                    Payée
                                                                  </Badge>
                                                                )}
                                                                <Badge className={cn(
                                                                  "text-xs",
                                                                  remainingBalance > 0 ? "bg-orange-100 text-orange-800" : "bg-green-100 text-green-800"
                                                                )}>
                                                                  {remainingBalance > 0 ? `${remainingBalance.toLocaleString()} DH restant` : 'Soldé'}
                                                                </Badge>
                                                              </div>
                                                            </div>
                                                          </CardContent>
                                                        </CollapsibleTrigger>
                                                        
                                                        <CollapsibleContent>
                                                          <CardContent className="pt-0 pb-3 px-4">
                                                            <div className="space-y-3 ml-6">
                                                              {/* Payment Details Table */}
                                                              <div className="bg-white rounded-lg border border-purple-200 overflow-hidden">
                                                                <table className="w-full text-sm">
                                                                  <thead className="bg-purple-100">
                                                                    <tr>
                                                                      <th className="px-4 py-2 text-left font-medium text-purple-900">Équipe</th>
                                                                      <th className="px-4 py-2 text-left font-medium text-purple-900">Tâche</th>
                                                                      <th className="px-4 py-2 text-right font-medium text-purple-900">Montant Total</th>
                                                                      <th className="px-4 py-2 text-right font-medium text-purple-900">Montant Reçu</th>
                                                                      <th className="px-4 py-2 text-right font-medium text-purple-900">Montant Payé</th>
                                                                      <th className="px-4 py-2 text-right font-medium text-purple-900">Solde Restant</th>
                                                                      <th className="px-4 py-2 text-center font-medium text-purple-900">Actions</th>
                                                                    </tr>
                                                                  </thead>
                                                                  <tbody>
                                                                    <tr className="border-t border-purple-200">
                                                                      <td className="px-4 py-3">{getTeamName(task.teamId)}</td>
                                                                      <td className="px-4 py-3 font-medium">{task.name}</td>
                                                                      <td className="px-4 py-3 text-right font-semibold">{(task.amount || 0).toLocaleString()} DH</td>
                                                                      <td className="px-4 py-3 text-right">
                                                                        <span className={cn(
                                                                          "font-medium",
                                                                          task.isReceived ? "text-green-600" : "text-gray-400"
                                                                        )}>
                                                                          {task.isReceived ? (task.amount || 0).toLocaleString() : '0'} DH
                                                                        </span>
                                                                      </td>
                                                                      <td className="px-4 py-3 text-right">
                                                                        <span className={cn(
                                                                          "font-medium",
                                                                          (task.paidAmount || 0) > 0 ? "text-blue-600" : "text-gray-400"
                                                                        )}>
                                                                          {(task.paidAmount || 0).toLocaleString()} DH
                                                                        </span>
                                                                      </td>
                                                                      <td className="px-4 py-3 text-right">
                                                                        <span className={cn(
                                                                          "font-medium",
                                                                          remainingBalance > 0 ? "text-orange-600" : "text-green-600"
                                                                        )}>
                                                                          {remainingBalance.toLocaleString()} DH
                                                                        </span>
                                                                      </td>
                                                                      <td className="px-4 py-3">
                                                                        <div className="flex items-center justify-center space-x-2">
                                                                          {!task.isReceived && (
                                                                            <Button
                                                                              size="sm"
                                                                              variant="outline"
                                                                              onClick={() => handleMarkAsReceived(task.id)}
                                                                              disabled={loading}
                                                                              className="gap-1"
                                                                            >
                                                                              <Receipt className="h-3 w-3" />
                                                                              Réceptionner
                                                                            </Button>
                                                                          )}
                                                                          {task.isReceived && !task.isPaid && (
                                                                            <Button
                                                                              size="sm"
                                                                              onClick={() => handleMarkAsPaid(task.id)}
                                                                              disabled={loading}
                                                                              className="gap-1"
                                                                            >
                                                                              <CreditCard className="h-3 w-3" />
                                                                              Payer
                                                                            </Button>
                                                                          )}
                                                                          {task.isPaid && (
                                                                            <Badge className="bg-green-100 text-green-800">
                                                                              <CheckCircle className="h-3 w-3 mr-1" />
                                                                              Terminé
                                                                            </Badge>
                                                                          )}
                                                                          <Button
                                                                            size="sm"
                                                                            variant="ghost"
                                                                            onClick={() => openPaymentModal(task)}
                                                                            className="gap-1"
                                                                          >
                                                                            <Edit className="h-3 w-3" />
                                                                            Gérer
                                                                          </Button>
                                                                        </div>
                                                                      </td>
                                                                    </tr>
                                                                  </tbody>
                                                                </table>
                                                              </div>
                                                              
                                                              {/* Task Description */}
                                                              {task.description && (
                                                                <div className="text-sm text-gray-600 bg-gray-50 p-3 rounded-lg">
                                                                  <strong>Description:</strong> {task.description}
                                                                </div>
                                                              )}
                                                            </div>
                                                          </CardContent>
                                                        </CollapsibleContent>
                                                      </Collapsible>
                                                    </Card>
                                                  );
                                                })
                                              )}
                                            </div>
                                          </CardContent>
                                        </CollapsibleContent>
                                      </Collapsible>
                                    </Card>
                                  );
                                })
                              )}
                            </div>
                          </CardContent>
                        </CollapsibleContent>
                      </Collapsible>
                    </Card>
                  );
                })
              )}
            </div>
          </CardContent>
        </Card>
      </div>

      {/* Payment Modal */}
      <Dialog open={paymentModalOpen} onOpenChange={setPaymentModalOpen}>
        <DialogContent className="max-w-md">
          <DialogHeader>
            <DialogTitle>Gérer le Paiement</DialogTitle>
          </DialogHeader>
          {selectedTask && (
            <div className="space-y-4">
              <div className="space-y-2">
                <h4 className="font-medium">{selectedTask.name}</h4>
                <p className="text-sm text-gray-600">{getTeamName(selectedTask.teamId)}</p>
                <div className="flex justify-between text-sm">
                  <span>Montant total:</span>
                  <span className="font-medium">{(selectedTask.amount || 0).toLocaleString()} DH</span>
                </div>
                <div className="flex justify-between text-sm">
                  <span>Montant payé:</span>
                  <span className="font-medium">{(selectedTask.paidAmount || 0).toLocaleString()} DH</span>
                </div>
                <div className="flex justify-between text-sm">
                  <span>Solde restant:</span>
                  <span className="font-medium">{((selectedTask.amount || 0) - (selectedTask.paidAmount || 0)).toLocaleString()} DH</span>
                </div>
              </div>
              
              <div className="space-y-3">
                <div className="flex items-center space-x-2">
                  <Checkbox
                    id="isReceived"
                    checked={selectedTask.isReceived}
                    onCheckedChange={(checked) => {
                      setSelectedTask(prev => prev ? {...prev, isReceived: !!checked} : null);
                    }}
                  />
                  <label htmlFor="isReceived" className="text-sm font-medium">
                    Marquer comme réceptionnée
                  </label>
                </div>
                
                <div className="flex items-center space-x-2">
                  <Checkbox
                    id="isPaid"
                    checked={selectedTask.isPaid}
                    onCheckedChange={(checked) => {
                      setSelectedTask(prev => prev ? {...prev, isPaid: !!checked} : null);
                    }}
                  />
                  <label htmlFor="isPaid" className="text-sm font-medium">
                    Marquer comme payée
                  </label>
                </div>
                
                <div className="space-y-2">
                  <label htmlFor="paidAmount" className="text-sm font-medium">
                    Montant payé
                  </label>
                  <Input
                    id="paidAmount"
                    type="number"
                    value={selectedTask.paidAmount || 0}
                    onChange={(e) => {
                      const value = parseFloat(e.target.value) || 0;
                      setSelectedTask(prev => prev ? {...prev, paidAmount: value} : null);
                    }}
                    placeholder="Montant payé"
                  />
                </div>
              </div>
              
              <div className="flex justify-end space-x-2">
                <Button variant="outline" onClick={() => setPaymentModalOpen(false)}>
                  Annuler
                </Button>
                <Button onClick={handleUpdatePayment} disabled={loading}>
                  {loading ? 'Mise à jour...' : 'Mettre à jour'}
                </Button>
              </div>
            </div>
          )}
        </DialogContent>
      </Dialog>
    </div>
  );
}
