import React, { useEffect, useRef } from "react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import * as z from "zod";
import { useGetSettings, useUpdateSettings, useValidateApiKey, getGetSettingsQueryKey } from "@workspace/api-client-react";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Form, FormControl, FormDescription, FormField, FormItem, FormLabel, FormMessage } from "@/components/ui/form";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Switch } from "@/components/ui/switch";
import { useToast } from "@/hooks/use-toast";
import { useQueryClient } from "@tanstack/react-query";
import { Key, Save, CheckCircle2, XCircle, ShieldAlert } from "lucide-react";

const settingsSchema = z.object({
  gemini_api_key: z.string().min(1, "مفتاح API مطلوب للتحقق"),
});

const prefsSchema = z.object({
  gemini_model: z.string(),
  theme: z.string(),
  email_notifications: z.boolean(),
});

export default function Settings() {
  const { toast } = useToast();
  const queryClient = useQueryClient();
  
  const { data: settings, isLoading } = useGetSettings({
    query: { queryKey: getGetSettingsQueryKey() }
  });
  
  const updateMutation = useUpdateSettings();
  const validateMutation = useValidateApiKey();
  const [isValidated, setIsValidated] = React.useState<boolean | null>(null);

  const apiForm = useForm<z.infer<typeof settingsSchema>>({
    resolver: zodResolver(settingsSchema),
    defaultValues: { gemini_api_key: "" },
  });

  const prefsForm = useForm<z.infer<typeof prefsSchema>>({
    resolver: zodResolver(prefsSchema),
    defaultValues: { 
      gemini_model: "gemini-2.0-flash", 
      theme: "dark",
      email_notifications: false
    },
  });

  const initRef = useRef(false);

  useEffect(() => {
    if (settings && !initRef.current) {
      prefsForm.reset({
        gemini_model: settings.gemini_model || "gemini-1.5-pro",
        theme: settings.theme || "dark",
        email_notifications: settings.email_notifications || false
      });
      initRef.current = true;
    }
  }, [settings, prefsForm]);

  const onValidateApiKey = (data: z.infer<typeof settingsSchema>) => {
    validateMutation.mutate({ data: { api_key: data.gemini_api_key } }, {
      onSuccess: (res) => {
        setIsValidated(res.valid);
        if (res.valid) {
          toast({ title: "مفتاح API صالح", description: "تم حفظ المفتاح بنجاح" });
          // If valid, save it
          updateMutation.mutate({ data: { gemini_api_key: data.gemini_api_key } }, {
            onSuccess: () => {
              queryClient.invalidateQueries({ queryKey: getGetSettingsQueryKey() });
            }
          });
        } else {
          toast({ 
            title: "مفتاح API غير صالح", 
            description: res.message,
            variant: "destructive" 
          });
        }
      },
      onError: () => {
        setIsValidated(false);
        toast({ 
          title: "فشل التحقق", 
          description: "حدث خطأ أثناء الاتصال بالخادم",
          variant: "destructive" 
        });
      }
    });
  };

  const onSavePrefs = (data: z.infer<typeof prefsSchema>) => {
    updateMutation.mutate({ data }, {
      onSuccess: () => {
        toast({ title: "تم حفظ الإعدادات بنجاح" });
        queryClient.invalidateQueries({ queryKey: getGetSettingsQueryKey() });
      },
      onError: () => {
        toast({ 
          title: "خطأ", 
          description: "لم يتم حفظ الإعدادات",
          variant: "destructive" 
        });
      }
    });
  };

  if (isLoading) {
    return <div className="p-8">جاري تحميل الإعدادات...</div>;
  }

  return (
    <div className="space-y-8 max-w-3xl animate-in fade-in">
      <div>
        <h1 className="text-3xl font-bold mb-2">الإعدادات</h1>
        <p className="text-muted-foreground">إدارة تفضيلات حسابك ومفاتيح API</p>
      </div>

      <Card className={`border-2 ${settings?.has_gemini_api_key ? 'border-border/50' : 'border-primary/50 shadow-[0_0_15px_rgba(201,168,76,0.15)]'} bg-card/60 backdrop-blur-sm relative overflow-hidden`}>
        {/* Glow effect for prominence */}
        {!settings?.has_gemini_api_key && (
          <div className="absolute top-0 right-0 w-64 h-64 bg-primary/10 blur-[50px] -z-10 rounded-full" />
        )}
        
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <Key className="w-5 h-5 text-primary" />
            إعدادات Gemini API
          </CardTitle>
          <CardDescription>
            مفتاح API الخاص بك مطلوب لتشغيل تحليل الوجه. لا يتم تخزين المفتاح الخاص بك بشكل دائم لأغراض أخرى.
          </CardDescription>
        </CardHeader>
        <CardContent>
          {settings?.has_gemini_api_key && (
            <div className="mb-6 p-4 bg-emerald-500/10 border border-emerald-500/20 rounded-lg flex items-start gap-3">
              <CheckCircle2 className="w-5 h-5 text-emerald-500 mt-0.5" />
              <div>
                <h4 className="font-medium text-emerald-500">تم إعداد مفتاح API</h4>
                <p className="text-sm text-emerald-500/80 mt-1">تطبيقك جاهز لاستخدام ميزات الذكاء الاصطناعي. أدخل مفتاحاً جديداً أدناه فقط إذا أردت تغييره.</p>
              </div>
            </div>
          )}

          {!settings?.has_gemini_api_key && (
             <div className="mb-6 p-4 bg-primary/10 border border-primary/20 rounded-lg flex items-start gap-3">
             <ShieldAlert className="w-5 h-5 text-primary mt-0.5" />
             <div>
               <h4 className="font-medium text-primary">مطلوب للتشغيل</h4>
               <p className="text-sm text-primary/80 mt-1">احصل على مفتاح مجاني من Google AI Studio والصقه هنا للبدء.</p>
             </div>
           </div>
          )}

          <Form {...apiForm}>
            <form onSubmit={apiForm.handleSubmit(onValidateApiKey)} className="space-y-4">
              <FormField
                control={apiForm.control}
                name="gemini_api_key"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Gemini API Key</FormLabel>
                    <div className="flex gap-2">
                      <FormControl>
                        <Input 
                          type="password" 
                          placeholder="AIzaSy..." 
                          {...field} 
                          dir="ltr" 
                          className="font-mono text-left" 
                        />
                      </FormControl>
                      <Button 
                        type="submit" 
                        disabled={validateMutation.isPending || !field.value}
                        className="min-w-28"
                      >
                        {validateMutation.isPending ? "جاري..." : "تحقق وحفظ"}
                      </Button>
                    </div>
                    {isValidated === false && (
                      <p className="text-sm text-destructive flex items-center mt-2">
                        <XCircle className="w-4 h-4 ml-1" />
                        المفتاح غير صالح أو انتهت صلاحيته
                      </p>
                    )}
                    <FormDescription>
                      يتم تشفير مفتاحك وتخزينه بأمان.
                    </FormDescription>
                  </FormItem>
                )}
              />
            </form>
          </Form>
        </CardContent>
      </Card>

      <Card className="border-border/50 bg-card/40 backdrop-blur-sm">
        <CardHeader>
          <CardTitle>التفضيلات العامة</CardTitle>
        </CardHeader>
        <CardContent>
          <Form {...prefsForm}>
            <form onSubmit={prefsForm.handleSubmit(onSavePrefs)} className="space-y-6">
              
              <FormField
                control={prefsForm.control}
                name="gemini_model"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>نموذج الذكاء الاصطناعي</FormLabel>
                    <Select onValueChange={field.onChange} defaultValue={field.value} dir="rtl">
                      <FormControl>
                        <SelectTrigger>
                          <SelectValue placeholder="اختر النموذج" />
                        </SelectTrigger>
                      </FormControl>
                      <SelectContent>
                        <SelectItem value="gemini-2.0-flash">Gemini 2.0 Flash (الأحدث والأسرع)</SelectItem>
                        <SelectItem value="gemini-2.0-flash-lite">Gemini 2.0 Flash Lite (اقتصادي)</SelectItem>
                        <SelectItem value="gemini-1.5-pro">Gemini 1.5 Pro (أفضل جودة)</SelectItem>
                      </SelectContent>
                    </Select>
                    <FormDescription>
                      يحدد جودة وسرعة تحليل ملامح الوجه
                    </FormDescription>
                  </FormItem>
                )}
              />

              <FormField
                control={prefsForm.control}
                name="theme"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>المظهر</FormLabel>
                    <Select onValueChange={field.onChange} defaultValue={field.value} dir="rtl">
                      <FormControl>
                        <SelectTrigger>
                          <SelectValue placeholder="اختر المظهر" />
                        </SelectTrigger>
                      </FormControl>
                      <SelectContent>
                        <SelectItem value="dark">داكن (الوضع الليلي الفاخر)</SelectItem>
                        <SelectItem value="system">تلقائي (حسب النظام)</SelectItem>
                      </SelectContent>
                    </Select>
                  </FormItem>
                )}
              />

              <FormField
                control={prefsForm.control}
                name="email_notifications"
                render={({ field }) => (
                  <FormItem className="flex flex-row items-center justify-between rounded-lg border border-border/50 p-4 bg-background/50">
                    <div className="space-y-0.5">
                      <FormLabel className="text-base">إشعارات البريد</FormLabel>
                      <FormDescription>
                        استلام نصائح لتسريحات الشعر وتحديثات دورية
                      </FormDescription>
                    </div>
                    <FormControl>
                      <Switch
                        checked={field.value}
                        onCheckedChange={field.onChange}
                      />
                    </FormControl>
                  </FormItem>
                )}
              />

              <Button type="submit" disabled={updateMutation.isPending} className="gap-2">
                <Save className="w-4 h-4" />
                {updateMutation.isPending ? "جاري الحفظ..." : "حفظ التفضيلات"}
              </Button>
            </form>
          </Form>
        </CardContent>
      </Card>
    </div>
  );
}
