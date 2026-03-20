import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { supabase } from '@/integrations/supabase/client';
import { User } from '@supabase/supabase-js';
import { 
  ArrowLeft, 
  Plus, 
  Trash2, 
  Phone, 
  Mail, 
  User as UserIcon,
  Star,
  Eye,
  PhoneCall
} from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Switch } from '@/components/ui/switch';
import { useToast } from '@/hooks/use-toast';
import { cn } from '@/lib/utils';

interface Contact {
  id: string;
  name: string;
  relationship: string;
  phone: string;
  email: string | null;
  is_primary: boolean;
  can_monitor: boolean;
}

const Contacts = () => {
  const navigate = useNavigate();
  const { toast } = useToast();
  const [user, setUser] = useState<User | null>(null);
  const [contacts, setContacts] = useState<Contact[]>([]);
  const [loading, setLoading] = useState(true);
  const [showForm, setShowForm] = useState(false);
  const [formData, setFormData] = useState({
    name: '',
    relationship: '',
    phone: '',
    email: '',
    is_primary: false,
    can_monitor: false,
  });

  useEffect(() => {
    const { data: { subscription } } = supabase.auth.onAuthStateChange((event, session) => {
      setUser(session?.user ?? null);
      if (!session?.user) {
        navigate('/auth');
      }
    });

    supabase.auth.getSession().then(({ data: { session } }) => {
      setUser(session?.user ?? null);
      if (!session?.user) {
        navigate('/auth');
      } else {
        fetchContacts(session.user.id);
      }
    });

    return () => subscription.unsubscribe();
  }, [navigate]);

  const fetchContacts = async (userId: string) => {
    try {
      const { data, error } = await supabase
        .from('emergency_contacts')
        .select('*')
        .eq('user_id', userId)
        .order('is_primary', { ascending: false });

      if (error) throw error;
      setContacts(data || []);
    } catch (error) {
      console.error('Error fetching contacts:', error);
    } finally {
      setLoading(false);
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!user) return;

    try {
      const { error } = await supabase.from('emergency_contacts').insert({
        user_id: user.id,
        name: formData.name,
        relationship: formData.relationship,
        phone: formData.phone,
        email: formData.email || null,
        is_primary: formData.is_primary,
        can_monitor: formData.can_monitor,
      });

      if (error) throw error;

      toast({
        title: 'Contacto agregado',
        description: `${formData.name} ha sido añadido a tus contactos de emergencia.`,
      });

      setFormData({
        name: '',
        relationship: '',
        phone: '',
        email: '',
        is_primary: false,
        can_monitor: false,
      });
      setShowForm(false);
      fetchContacts(user.id);
    } catch (error) {
      console.error('Error adding contact:', error);
      toast({
        title: 'Error',
        description: 'No se pudo agregar el contacto.',
        variant: 'destructive',
      });
    }
  };

  const deleteContact = async (id: string) => {
    try {
      const { error } = await supabase
        .from('emergency_contacts')
        .delete()
        .eq('id', id);

      if (error) throw error;

      toast({
        title: 'Contacto eliminado',
        description: 'El contacto ha sido eliminado.',
      });

      setContacts(contacts.filter(c => c.id !== id));
    } catch (error) {
      console.error('Error deleting contact:', error);
      toast({
        title: 'Error',
        description: 'No se pudo eliminar el contacto.',
        variant: 'destructive',
      });
    }
  };

  const callContact = (phone: string, name: string) => {
    // In a real app, this would integrate with calling functionality
    // For now, we'll use the native tel: protocol
    window.location.href = `tel:${phone}`;
    toast({
      title: 'Llamando...',
      description: `Iniciando llamada a ${name}`,
    });
  };

  return (
    <div className="min-h-screen bg-background">
      {/* Header */}
      <header className="sticky top-0 z-40 bg-background/80 backdrop-blur-lg border-b border-border/50">
        <div className="container flex items-center gap-4 h-16 px-4">
          <Button variant="ghost" size="icon" onClick={() => navigate('/')}>
            <ArrowLeft className="w-5 h-5" />
          </Button>
          <div className="flex-1">
            <h1 className="font-display font-bold text-lg">Contactos de Emergencia</h1>
            <p className="text-xs text-muted-foreground">Familiares y cuidadores</p>
          </div>
          <Button
            size="icon"
            className="rounded-full gradient-primary"
            onClick={() => setShowForm(true)}
          >
            <Plus className="w-5 h-5" />
          </Button>
        </div>
      </header>

      <main className="container px-4 py-6 space-y-4">
        {/* Add Contact Form */}
        {showForm && (
          <div className="glass-card rounded-2xl p-5 animate-scale-in">
            <h3 className="font-display font-bold mb-4">Agregar Contacto</h3>
            <form onSubmit={handleSubmit} className="space-y-4">
              <div className="space-y-2">
                <Label htmlFor="name">Nombre</Label>
                <Input
                  id="name"
                  value={formData.name}
                  onChange={(e) => setFormData({ ...formData, name: e.target.value })}
                  placeholder="Nombre completo"
                  required
                />
              </div>

              <div className="space-y-2">
                <Label htmlFor="relationship">Relación</Label>
                <Input
                  id="relationship"
                  value={formData.relationship}
                  onChange={(e) => setFormData({ ...formData, relationship: e.target.value })}
                  placeholder="Ej: Esposo, Hija, Amiga"
                  required
                />
              </div>

              <div className="space-y-2">
                <Label htmlFor="phone">Teléfono</Label>
                <Input
                  id="phone"
                  type="tel"
                  value={formData.phone}
                  onChange={(e) => setFormData({ ...formData, phone: e.target.value })}
                  placeholder="+52 123 456 7890"
                  required
                />
              </div>

              <div className="space-y-2">
                <Label htmlFor="email">Email (opcional)</Label>
                <Input
                  id="email"
                  type="email"
                  value={formData.email}
                  onChange={(e) => setFormData({ ...formData, email: e.target.value })}
                  placeholder="email@ejemplo.com"
                />
              </div>

              <div className="flex items-center justify-between p-3 rounded-xl bg-muted/50">
                <div>
                  <p className="font-medium text-sm">Contacto principal</p>
                  <p className="text-xs text-muted-foreground">Será notificado primero</p>
                </div>
                <Switch
                  checked={formData.is_primary}
                  onCheckedChange={(checked) => setFormData({ ...formData, is_primary: checked })}
                />
              </div>

              <div className="flex items-center justify-between p-3 rounded-xl bg-muted/50">
                <div>
                  <p className="font-medium text-sm">Permitir monitoreo</p>
                  <p className="text-xs text-muted-foreground">Puede ver tus signos vitales</p>
                </div>
                <Switch
                  checked={formData.can_monitor}
                  onCheckedChange={(checked) => setFormData({ ...formData, can_monitor: checked })}
                />
              </div>

              <div className="flex gap-3">
                <Button
                  type="button"
                  variant="outline"
                  className="flex-1"
                  onClick={() => setShowForm(false)}
                >
                  Cancelar
                </Button>
                <Button type="submit" className="flex-1 gradient-primary">
                  Agregar
                </Button>
              </div>
            </form>
          </div>
        )}

        {/* Contacts List */}
        {loading ? (
          <div className="flex items-center justify-center py-12">
            <div className="w-8 h-8 border-2 border-primary/30 border-t-primary rounded-full animate-spin" />
          </div>
        ) : contacts.length === 0 ? (
          <div className="flex flex-col items-center justify-center py-12 text-center">
            <UserIcon className="w-16 h-16 text-muted-foreground/50 mb-4" />
            <h3 className="font-display font-bold text-lg">Sin contactos</h3>
            <p className="text-muted-foreground mt-2 max-w-xs">
              Agrega contactos de emergencia para que puedan ser notificados en caso de alerta.
            </p>
            <Button
              onClick={() => setShowForm(true)}
              className="mt-4 gradient-primary"
            >
              <Plus className="w-4 h-4 mr-2" />
              Agregar contacto
            </Button>
          </div>
        ) : (
          <div className="space-y-3">
            {contacts.map((contact) => (
              <div
                key={contact.id}
                className="glass-card rounded-2xl p-4 animate-fade-in"
              >
                <div className="flex items-start gap-4">
                  <div className={cn(
                    "w-12 h-12 rounded-full flex items-center justify-center shrink-0",
                    contact.is_primary ? "gradient-primary" : "bg-muted"
                  )}>
                    <UserIcon className={cn(
                      "w-6 h-6",
                      contact.is_primary ? "text-white" : "text-muted-foreground"
                    )} />
                  </div>

                  <div className="flex-1 min-w-0">
                    <div className="flex items-center gap-2">
                      <h4 className="font-display font-bold truncate">{contact.name}</h4>
                      {contact.is_primary && (
                        <Star className="w-4 h-4 text-warning fill-warning shrink-0" />
                      )}
                    </div>
                    <p className="text-sm text-muted-foreground">{contact.relationship}</p>

                    <div className="flex flex-wrap gap-2 mt-2">
                      <div className="flex items-center gap-1 text-xs text-muted-foreground">
                        <Phone className="w-3 h-3" />
                        {contact.phone}
                      </div>
                      {contact.email && (
                        <div className="flex items-center gap-1 text-xs text-muted-foreground">
                          <Mail className="w-3 h-3" />
                          {contact.email}
                        </div>
                      )}
                    </div>

                    {contact.can_monitor && (
                      <div className="flex items-center gap-1 mt-2 text-xs text-success">
                        <Eye className="w-3 h-3" />
                        Puede monitorear
                      </div>
                    )}
                  </div>

                  <div className="flex flex-col gap-2">
                    <Button
                      variant="outline"
                      size="icon"
                      className="rounded-full border-success text-success hover:bg-success/10"
                      onClick={() => callContact(contact.phone, contact.name)}
                    >
                      <PhoneCall className="w-4 h-4" />
                    </Button>
                    <Button
                      variant="ghost"
                      size="icon"
                      className="rounded-full text-destructive hover:bg-destructive/10"
                      onClick={() => deleteContact(contact.id)}
                    >
                      <Trash2 className="w-4 h-4" />
                    </Button>
                  </div>
                </div>
              </div>
            ))}
          </div>
        )}
      </main>
    </div>
  );
};

export default Contacts;
