'use client';

import React, { useState } from 'react';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { 
  Building2, 
  Mail, 
  Phone, 
  Globe, 
  MapPin, 
  X, 
  CreditCard, 
  User, 
  Lock, 
  UserCircle,
  ChevronLeft,
  ChevronRight,
  CheckCircle,
  LayoutGrid,
  BarChart3,
  Wallet,
  Users,
  ClipboardList,
  Check,
} from 'lucide-react';
import {
  COMPANY_MODULES,
  COMPANY_MODULE_INFO,
  MODULE_DEPENDENCIES,
  resolveCompanyModules,
  type CompanyModule,
} from '@/shared/constants/company-modules';
import { Input } from '@/shared/components/ui/Input/Input';
import { Select } from '@/shared/components/ui/Select/Select';
import { Button } from '@/shared/components/ui/Button/Button';
import { useToast } from '@/shared/contexts/ToastContext';
import { useLoading } from '@/shared/contexts/LoadingContext';
import { companyService } from '@/shared/services/core/company.service';
import type { Company } from '@/shared/services/core/company.service';
import { formatMoney, modulePlansService, subscriptionTotal, type BillingCycle, type ModulePlan } from '@/features/platform/services/module-plans.service';
import styles from './CompanyForm.module.css';

interface CompanyFormProps {
  company?: Company | null;
  onSuccess: () => void;
  onCancel: () => void;
}

// Schema para criação de escola com admin - baseado na tabela companies
const createCompanySchema = z.object({
  // Dados da Escola
  name: z.string().min(3, 'Nome deve ter no mínimo 3 caracteres'),
  document: z.string().optional(),
  email: z.string().email('Email inválido').optional(),
  phone: z.string().optional(),
  website: z.string().optional(),
  // Endereço - apenas campos que existem na tabela
  country: z.string().min(1, 'País é obrigatório'),
  province: z.string().optional(),
  city: z.string().optional(),
  address: z.string().optional(),
  postalCode: z.string().optional(),
  timezone: z.string().optional(),
  currency: z.string().optional(),
  // Dados do Administrador
  adminFirstName: z.string().min(2, 'Nome do administrador deve ter no mínimo 2 caracteres'),
  adminLastName: z.string().min(2, 'Apelido do administrador deve ter no mínimo 2 caracteres'),
  adminUsername: z.string().min(3, 'Username deve ter no mínimo 3 caracteres'),
  adminEmail: z.string().email('Email do administrador inválido'),
  adminPassword: z.string().min(8, 'Senha deve ter no mínimo 8 caracteres'),
});

// Schema para edição (sem admin)
const updateCompanySchema = z.object({
  name: z.string().min(3, 'Nome deve ter no mínimo 3 caracteres').optional(),
  document: z.string().optional(),
  email: z.string().email('Email inválido').optional(),
  phone: z.string().optional(),
  website: z.string().optional(),
  country: z.string().optional(),
  province: z.string().optional(),
  city: z.string().optional(),
  address: z.string().optional(),
  postalCode: z.string().optional(),
  timezone: z.string().optional(),
  currency: z.string().optional(),
});

const getErrorMessage = (error: any): string | undefined => {
  if (!error) return undefined;
  if (typeof error === 'string') return error;
  if (error.message) return error.message;
  return undefined;
};

const extractAddress = (company: Company | null | undefined) => {
  if (!company) return '';
  return company.address || '';
};

const getDocument = (company: Company | null | undefined) => {
  if (!company) return '';
  return company.tax_number || '';
};

// Steps definition
const STEPS = [
  { id: 'company', label: 'Dados da escola', icon: Building2 },
  { id: 'address', label: 'Endereço', icon: MapPin },
  { id: 'modules', label: 'Módulos', icon: LayoutGrid },
  { id: 'admin', label: 'Administrador', icon: UserCircle },
];

const MODULE_ICONS: Record<CompanyModule, React.ReactNode> = {
  school: <ClipboardList size={18} />,
  assessment: <BarChart3 size={18} />,
  finance: <Wallet size={18} />,
  hr: <Users size={18} />,
};

export const CompanyForm: React.FC<CompanyFormProps> = ({
  company,
  onSuccess,
  onCancel,
}) => {
  const isEditing = !!company;
  const [isSubmitting, setIsSubmitting] = React.useState(false);
  const [currentStep, setCurrentStep] = useState(0);
  // Nenhum módulo vem por defeito; na edição vêm da escola
  const [modules, setModules] = useState<CompanyModule[]>(() =>
    company ? resolveCompanyModules(company.modules) : []
  );
  const [modulesError, setModulesError] = useState<string | null>(null);
  // Planos de pagamento por módulo
  const [plans, setPlans] = useState<ModulePlan[]>([]);
  const [billingCycle, setBillingCycle] = useState<BillingCycle>(company?.billing_cycle === 'ANNUAL' ? 'ANNUAL' : 'MONTHLY');
  React.useEffect(() => {
    modulePlansService.list().then(setPlans).catch(() => setPlans([]));
  }, []);
  const currency = plans[0]?.currency ?? 'MZN';
  const priceOf = (module: CompanyModule) => {
    const plan = plans.find((p) => p.module === module);
    return plan ? (billingCycle === 'ANNUAL' ? plan.annualPrice : plan.monthlyPrice) : 0;
  };
  const total = subscriptionTotal(plans, modules, billingCycle);
  // Ligar um módulo liga também aquilo de que depende; desligar desliga quem depende dele
  const toggleModule = (module: CompanyModule) => {
    setModulesError(null);
    setModules((prev) => {
      if (prev.includes(module)) {
        const dependents = COMPANY_MODULES.filter((m) => (MODULE_DEPENDENCIES[m] ?? []).includes(module));
        return prev.filter((m) => m !== module && !dependents.includes(m));
      }
      return COMPANY_MODULES.filter((m) => m === module || prev.includes(m) || (MODULE_DEPENDENCIES[module] ?? []).includes(m));
    });
  };
  const { showSuccess, showError } = useToast();
  const { startLoading, stopLoading } = useLoading();

  const isCreating = !isEditing;
  const schema = isEditing ? updateCompanySchema : createCompanySchema;

  const {
    register,
    handleSubmit,
    formState: { errors },
    trigger,
  } = useForm<any>({
    resolver: zodResolver(schema),
    defaultValues: isEditing && company ? {
      name: company.name || '',
      document: getDocument(company),
      email: company.email || '',
      phone: company.phone || '',
      website: company.website || '',
      country: company.country || 'Moçambique',
      province: company.province || '',
      city: company.city || '',
      address: extractAddress(company),
      postalCode: company.postalCode || '',
      timezone: company.timezone || 'Africa/Maputo',
      currency: company.currency || 'MZN',
    } : {
      name: '',
      document: '',
      email: '',
      phone: '',
      website: '',
      country: 'Moçambique',
      province: '',
      city: '',
      address: '',
      postalCode: '',
      timezone: 'Africa/Maputo',
      currency: 'MZN',
      adminFirstName: '',
      adminLastName: '',
      adminUsername: '',
      adminEmail: '',
      adminPassword: '',
    },
  });

  // Steps para criação (com admin) ou edição (sem admin)
  const getSteps = () => {
    if (isEditing) {
      return STEPS.filter((step) => step.id !== 'admin');
    }
    return STEPS;
  };

  const steps = getSteps();
  const totalSteps = steps.length;

  // Validar passo atual
  const validateStep = async (step: number) => {
    const stepFields = getStepFields(step);
    if (stepFields.length === 0) return true;
    
    const result = await trigger(stepFields as any);
    return result;
  };

  // Campos por passo
  const getStepFields = (step: number): string[] => {
    const stepId = steps[step]?.id;
    
    switch (stepId) {
      case 'company':
        return ['name', 'document', 'email', 'phone', 'website'];
      case 'address':
        return ['country', 'province', 'city', 'address', 'postalCode', 'timezone', 'currency'];
      case 'admin':
        return ['adminFirstName', 'adminLastName', 'adminUsername', 'adminEmail', 'adminPassword'];
      default:
        return [];
    }
  };

  const nextStep = async () => {
    if (steps[currentStep]?.id === 'modules' && modules.length === 0) {
      setModulesError('Escolha pelo menos um módulo.');
      return;
    }
    if (currentStep < totalSteps - 1) {
      const isValid = await validateStep(currentStep);
      if (isValid) {
        setCurrentStep(currentStep + 1);
      }
    }
  };

  const prevStep = () => {
    if (currentStep > 0) {
      setCurrentStep(currentStep - 1);
    }
  };

  const isLastStep = currentStep === totalSteps - 1;
  const isFirstStep = currentStep === 0;

  // Renderizar campos por passo
  const renderStepFields = () => {
    const stepId = steps[currentStep]?.id;

    switch (stepId) {
      case 'company':
        return (
          <div className={styles.fields}>
            <div className={styles.field}>
              <Input
                label="Nome da escola"
                placeholder="Ex: Orbita Moçambique"
                leftIcon={<Building2 size={16} />}
                {...register('name')}
                error={getErrorMessage(errors.name)}
                fullWidth
              />
            </div>
            <div className={styles.field}>
              <Input
                label="NUIT"
                placeholder="Ex: 123456789"
                {...register('document')}
                error={getErrorMessage(errors.document)}
                fullWidth
              />
            </div>
            <div className={styles.field}>
              <Input
                label="Email"
                type="email"
                placeholder="contacto@escola.co.mz"
                leftIcon={<Mail size={16} />}
                {...register('email')}
                error={getErrorMessage(errors.email)}
                fullWidth
              />
            </div>
            <div className={styles.field}>
              <Input
                label="Telefone"
                placeholder="(+258) 82 123 4567"
                leftIcon={<Phone size={16} />}
                {...register('phone')}
                error={getErrorMessage(errors.phone)}
                fullWidth
              />
            </div>
            <div className={styles.field}>
              <Input
                label="Website"
                placeholder="www.escola.co.mz"
                leftIcon={<Globe size={16} />}
                {...register('website')}
                error={getErrorMessage(errors.website)}
                fullWidth
              />
            </div>
           
          </div>
        );

      case 'address':
        return (
          <div className={styles.fields}>
            <div className={styles.field}>
              <Input
                label="Endereço"
                placeholder="Ex: Av. Julius Nyerere, 1234, Sommerschield"
                leftIcon={<MapPin size={16} />}
                {...register('address')}
                error={getErrorMessage(errors.address)}
                fullWidth
              />
            </div>
            <div className={styles.field}>
              <Input
                label="Cidade"
                placeholder="Ex: Maputo"
                {...register('city')}
                error={getErrorMessage(errors.city)}
                fullWidth
              />
            </div>
            <div className={styles.field}>
              <Select
                label="Província"
                options={[
                  { value: 'Cidade de Maputo', label: 'Cidade de Maputo' },
                  { value: 'Maputo', label: 'Maputo' },
                  { value: 'Gaza', label: 'Gaza' },
                  { value: 'Inhambane', label: 'Inhambane' },
                  { value: 'Sofala', label: 'Sofala' },
                  { value: 'Manica', label: 'Manica' },
                  { value: 'Tete', label: 'Tete' },
                  { value: 'Zambézia', label: 'Zambézia' },
                  { value: 'Nampula', label: 'Nampula' },
                  { value: 'Cabo Delgado', label: 'Cabo Delgado' },
                  { value: 'Niassa', label: 'Niassa' },
                ]}
                {...register('province')}
                error={getErrorMessage(errors.province)}
                fullWidth
              />
            </div>
            <div className={styles.field}>
              <Input
                label="Código Postal"
                placeholder="Ex: 1100"
                {...register('postalCode')}
                error={getErrorMessage(errors.postalCode)}
                fullWidth
              />
            </div>
            <div className={styles.field}>
              <Select
                label="País"
                options={[
                  { value: 'Moçambique', label: 'Moçambique' },
                  { value: 'África do Sul', label: 'África do Sul' },
                  { value: 'Tanzânia', label: 'Tanzânia' },
                  { value: 'Malawi', label: 'Malawi' },
                  { value: 'Zâmbia', label: 'Zâmbia' },
                  { value: 'Zimbábue', label: 'Zimbábue' },
                  { value: 'Suazilândia', label: 'Suazilândia' },
                ]}
                {...register('country')}
                error={getErrorMessage(errors.country)}
                fullWidth
              />
            </div>
            <div className={styles.field}>
              <Input
                label="Fuso Horário"
                placeholder="Africa/Maputo"
                {...register('timezone')}
                error={getErrorMessage(errors.timezone)}
                fullWidth
              />
            </div>
            <div className={styles.field}>
              <Input
                label="Moeda"
                placeholder="MZN"
                {...register('currency')}
                error={getErrorMessage(errors.currency)}
                fullWidth
              />
            </div>
          </div>
        );

      case 'admin':
        return (
          <div className={styles.fields}>
            <div className={styles.field}>
              <Input
                label="Nome do Administrador"
                placeholder="Ex: João"
                leftIcon={<User size={16} />}
                {...register('adminFirstName')}
                error={getErrorMessage(errors.adminFirstName)}
                fullWidth
              />
            </div>
            <div className={styles.field}>
              <Input
                label="Apelido"
                placeholder="Ex: Silva"
                leftIcon={<User size={16} />}
                {...register('adminLastName')}
                error={getErrorMessage(errors.adminLastName)}
                fullWidth
              />
            </div>
            <div className={styles.field}>
              <Input
                label="Username"
                placeholder="Ex: joao.silva"
                leftIcon={<UserCircle size={16} />}
                {...register('adminUsername')}
                error={getErrorMessage(errors.adminUsername)}
                fullWidth
              />
            </div>
            <div className={styles.field}>
              <Input
                label="Email do Administrador"
                type="email"
                placeholder="admin@escola.co.mz"
                leftIcon={<Mail size={16} />}
                {...register('adminEmail')}
                error={getErrorMessage(errors.adminEmail)}
                fullWidth
              />
            </div>
            <div className={styles.field}>
              <Input
                label="Palavra-passe"
                type="password"
                placeholder="Introduza uma senha forte"
                leftIcon={<Lock size={16} />}
                {...register('adminPassword')}
                error={getErrorMessage(errors.adminPassword)}
                fullWidth
              />
            </div>
          </div>
        );

      case 'modules':
        return (
          <div className={styles.modulesStep}>
            <p className={styles.modulesHint}>
              Escolha o que esta escola vai usar (pelo menos um). Os módulos desligados não aparecem no menu e ficam
              bloqueados. Pode mudar isto mais tarde.
            </p>
            <div className={styles.cycle} role="radiogroup" aria-label="Ciclo de pagamento">
              {(['MONTHLY', 'ANNUAL'] as BillingCycle[]).map((cycle) => (
                <button
                  key={cycle}
                  type="button"
                  role="radio"
                  aria-checked={billingCycle === cycle}
                  className={billingCycle === cycle ? styles.cycleOn : styles.cycleOff}
                  onClick={() => setBillingCycle(cycle)}
                >
                  {cycle === 'MONTHLY' ? 'Pagamento mensal' : 'Pagamento anual'}
                </button>
              ))}
            </div>
            <div className={styles.moduleGrid}>
              {COMPANY_MODULES.map((module) => {
                const info = COMPANY_MODULE_INFO[module];
                const on = modules.includes(module);
                return (
                  <button
                    key={module}
                    type="button"
                    role="switch"
                    aria-checked={on}
                    className={`${styles.moduleCard} ${on ? styles.moduleCardOn : ''}`}
                    onClick={() => toggleModule(module)}
                  >
                    <span className={styles.moduleIcon} style={{ '--tone': info.tone } as React.CSSProperties}>
                      {MODULE_ICONS[module]}
                    </span>
                    <span className={styles.moduleText}>
                      <strong>{info.label}</strong>
                      <small>{info.description}</small>
                      {(MODULE_DEPENDENCIES[module] ?? []).length > 0 && (
                        <small className={styles.moduleNeeds}>
                          Precisa de: {(MODULE_DEPENDENCIES[module] ?? []).map((d) => COMPANY_MODULE_INFO[d].label).join(', ')}
                        </small>
                      )}
                    </span>
                    <span className={styles.modulePrice}>
                      {formatMoney(priceOf(module), currency)}
                      <small>{billingCycle === 'ANNUAL' ? '/ano' : '/mês'}</small>
                    </span>
                    <span className={styles.moduleCheck} aria-hidden>{on && <Check size={14} />}</span>
                  </button>
                );
              })}
            </div>
            <div className={styles.totalBar}>
              <span>Total a pagar ({modules.length} {modules.length === 1 ? 'módulo' : 'módulos'})</span>
              <strong>{formatMoney(total, currency)}<small>{billingCycle === 'ANNUAL' ? '/ano' : '/mês'}</small></strong>
            </div>
            <p className={modulesError ? styles.modulesError : styles.modulesCount}>
              {modulesError ?? `${modules.length} de ${COMPANY_MODULES.length} módulos escolhidos`}
            </p>
          </div>
        );

      default:
        return null;
    }
  };


  // Função helper para extrair nome da escola da resposta
const extractCompanyName = (response: any, fallbackName: string = 'Escola'): string => {
  if (!response) return fallbackName;
  
  // Tentar diferentes estruturas de resposta
  const paths = [
    () => response?.data?.company?.name,
    () => response?.company?.name,
    () => response?.name,
    () => response?.data?.name,
    () => response?.data?.data?.company?.name,
    () => response?.data?.data?.name,
  ];

  for (const path of paths) {
    const value = path();
    if (value && typeof value === 'string') {
      return value;
    }
  }

  return fallbackName;
};

// Função helper para extrair nome do administrador
const extractAdminName = (response: any): string => {
  if (!response) return 'administrador';
  
  const paths = [
    () => response?.data?.administrator?.firstName,
    () => response?.administrator?.firstName,
    () => response?.data?.admin?.firstName,
    () => response?.admin?.firstName,
  ];

  for (const path of paths) {
    const firstName = path();
    if (firstName) {
      const lastName = response?.data?.administrator?.lastName || 
                       response?.administrator?.lastName || 
                       response?.data?.admin?.lastName || 
                       response?.admin?.lastName || '';
      return `${firstName} ${lastName}`.trim();
    }
  }

  return 'administrador';
};

const onSubmit = async (data: any) => {
  if (modules.length === 0) {
    setModulesError('Escolha pelo menos um módulo.');
    setCurrentStep(steps.findIndex((step) => step.id === 'modules'));
    return;
  }
  try {
    setIsSubmitting(true);
    startLoading();

    if (isEditing && company) {
      const payload: any = {
        name: data.name,
        legalName: data.name,
      };

      if (data.document) payload.taxNumber = data.document;
      if (data.email) payload.email = data.email;
      if (data.phone) payload.phone = data.phone;
      if (data.website) payload.website = data.website;
      if (data.country) payload.country = data.country;
      if (data.province) payload.province = data.province;
      if (data.city) payload.city = data.city;
      if (data.address) payload.address = data.address;
      if (data.postalCode) payload.postalCode = data.postalCode;
      if (data.timezone) payload.timezone = data.timezone;
      if (data.currency) payload.currency = data.currency;
      payload.modules = modules;
      payload.billingCycle = billingCycle;

      const response = await companyService.update(company.uuid, payload);
      const companyName = extractCompanyName(response, company.name);
      showSuccess('Escola atualizada', `${companyName} foi atualizada com sucesso`);
    } else {
      const companyData: any = {
        name: data.name,
        country: data.country || 'Moçambique',
      };

      if (data.document) companyData.taxNumber = data.document;
      if (data.email) companyData.email = data.email;
      if (data.phone) companyData.phone = data.phone;
      if (data.website) companyData.website = data.website;
      if (data.province) companyData.province = data.province;
      if (data.city) companyData.city = data.city;
      if (data.address) companyData.address = data.address;
      if (data.postalCode) companyData.postalCode = data.postalCode;
      if (data.timezone) companyData.timezone = data.timezone;
      if (data.currency) companyData.currency = data.currency;
      companyData.modules = modules;
      companyData.billingCycle = billingCycle;

      const adminData = {
        firstName: data.adminFirstName,
        lastName: data.adminLastName,
        username: data.adminUsername,
        email: data.adminEmail,
        password: data.adminPassword,
      };

      const payload = {
        company: companyData,
        admin: adminData,
      };


      const response = await companyService.create(payload);

      const companyName = extractCompanyName(response, data.name);
      const adminName = extractAdminName(response);

      showSuccess(
        'Escola criada com sucesso! 🎉',
        `${companyName} foi criada com sucesso! O administrador ${adminName} foi criado automaticamente.`
      );
    }

    onSuccess();
  } catch (error: any) {
    console.error('❌ Erro ao guardar escola:', error);
    
    if (error.response) {
      console.error('📥 Resposta de erro:', {
        status: error.response.status,
        data: error.response.data,
      });
    }
    
    let errorMessage = 'Erro ao guardar escola. Tente novamente.';
    if (error.response?.data?.message) {
      errorMessage = error.response.data.message;
    } else if (error.response?.data?.errors) {
      const messages = Object.values(error.response.data.errors).flat();
      errorMessage = messages.join(', ');
    } else if (error.message) {
      errorMessage = error.message;
    }
    
    showError('Erro', errorMessage);
  } finally {
    setIsSubmitting(false);
    stopLoading();
  }
};

  // Informações adicionais
  const infoItems = [
    { label: 'Moeda', value: 'MZN (Metical)', icon: CreditCard },
    { label: 'Fuso Horário', value: 'UTC+2 (Maputo)', icon: Globe },
  ];

  return (
    <form onSubmit={handleSubmit(onSubmit)} className={styles.form}>
      {/* Steps Indicator */}
      {(
        <div className={styles.stepsIndicator}>
          {steps.map((step, index) => (
            <div key={step.id} className={styles.stepItem}>
              <div 
                className={`${styles.stepDot} ${index <= currentStep ? styles.active : ''} ${index < currentStep ? styles.completed : ''}`}
                onClick={() => {
                  if (index < currentStep || isEditing) {
                    setCurrentStep(index);
                  }
                }}
              >
                {index < currentStep ? (
                  <CheckCircle size={16} />
                ) : (
                  <step.icon size={16} />
                )}
              </div>
              <div
                className={styles.stepLabel}
                onClick={() => {
                  if (index < currentStep || isEditing) setCurrentStep(index);
                }}
                style={index < currentStep || isEditing ? { cursor: 'pointer' } : undefined}
              >
                {step.label}
              </div>
              {index < steps.length - 1 && (
                <div className={`${styles.stepLine} ${index < currentStep ? styles.completed : ''}`} />
              )}
            </div>
          ))}
        </div>
      )}

      {/* Step Content */}
      <div className={styles.stepContent}>
        {renderStepFields()}
      </div>

      {/* Info Boxes (apenas no passo de endereço) */}
      {steps[currentStep]?.id === 'address' && (
        <div className={styles.infoGrid}>
          {infoItems.map((item, index) => (
            <div key={index} className={styles.infoBox}>
              <item.icon size={20} className={styles.infoIcon} />
              <div className={styles.infoContent}>
                <span className={styles.infoLabel}>{item.label}</span>
                <span className={styles.infoValue}>{item.value}</span>
              </div>
            </div>
          ))}
        </div>
      )}

      {/* Actions */}
      <div className={styles.actions}>
        <div className={styles.actionsLeft}>
          {!isFirstStep && (
            <Button
              type="button"
              variant="secondary"
              onClick={prevStep}
              icon={<ChevronLeft size={18} />}
            >
              Anterior
            </Button>
          )}
        </div>
        <div className={styles.actionsRight}>
          <Button
            type="button"
            variant="secondary"
            onClick={onCancel}
            icon={<X size={18} />}
          >
            Cancelar
          </Button>
          
          {isEditing && !isLastStep && (
            <Button type="button" variant="secondary" onClick={nextStep} iconPosition="right" icon={<ChevronRight size={18} />}>
              Próximo
            </Button>
          )}
          {!isLastStep && isCreating ? (
            <Button
              type="button"
              onClick={nextStep}
              iconPosition="right"
              icon={<ChevronRight size={18} />}
            >
              Próximo
            </Button>
          ) : (
            <Button
              type="submit"
              isLoading={isSubmitting}
              icon={isEditing ? <Building2 size={18} /> : <CheckCircle size={18} />}
            >
              {isEditing ? 'Guardar alterações' : 'Criar escola'}
            </Button>
          )}
        </div>
      </div>
    </form>
  );
};