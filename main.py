import customtkinter as ctk
import time
import threading
from database import init_db, get_latest_sensor_reading, get_db_connection
from simulation import simulador_singleton
import psycopg2.extras
import os

# Configuración de CustomTkinter para estilo Premium
ctk.set_appearance_mode("dark")  # Modo oscuro por defecto
ctk.set_default_color_theme("blue")  # Tema azul similar a B-MON

class BMonApp(ctk.CTk):
    def __init__(self):
        super().__init__()

        self.title("B-MON: Dashboard Especialista (Modo Evaluación)")
        self.geometry("900x600")

        # Iniciar base de datos (Auto-Configurable)
        print("Iniciando conexión a base de datos...")
        init_db()

        # Iniciar modo simulación automáticamente (Modo Demo)
        simulador_singleton.start()

        # Configurar grid principal
        self.grid_rowconfigure(0, weight=1)
        self.grid_columnconfigure(1, weight=1)

        # Crear barra lateral (Sidebar)
        self.sidebar_frame = ctk.CTkFrame(self, width=200, corner_radius=0)
        self.sidebar_frame.grid(row=0, column=0, sticky="nsew")
        self.sidebar_frame.grid_rowconfigure(4, weight=1)

        self.logo_label = ctk.CTkLabel(self.sidebar_frame, text="B-MON", font=ctk.CTkFont(size=24, weight="bold"))
        self.logo_label.grid(row=0, column=0, padx=20, pady=(20, 10))
        
        self.subtitle_label = ctk.CTkLabel(self.sidebar_frame, text="Portal Médico", text_color="gray", font=ctk.CTkFont(size=12))
        self.subtitle_label.grid(row=1, column=0, padx=20, pady=(0, 20))

        self.btn_dashboard = ctk.CTkButton(self.sidebar_frame, text="Dashboard / Sensores", command=self.show_dashboard)
        self.btn_dashboard.grid(row=2, column=0, padx=20, pady=10)

        self.btn_protesis = ctk.CTkButton(self.sidebar_frame, text="Prótesis & Hardware", command=self.show_protesis)
        self.btn_protesis.grid(row=3, column=0, padx=20, pady=10)

        self.status_label = ctk.CTkLabel(self.sidebar_frame, text="Status: Conectado (Demo)", text_color="green")
        self.status_label.grid(row=5, column=0, padx=20, pady=20)

        # Frame Principal (donde cambian las vistas)
        self.main_frame = ctk.CTkFrame(self, corner_radius=10)
        self.main_frame.grid(row=0, column=1, padx=20, pady=20, sticky="nsew")

        # === COMPONENTES DEL DASHBOARD ===
        self.dashboard_frame = ctk.CTkFrame(self.main_frame, fg_color="transparent")
        self.dashboard_frame.pack(fill="both", expand=True)

        self.title_dash = ctk.CTkLabel(self.dashboard_frame, text="Monitor de Paciente en Tiempo Real", font=ctk.CTkFont(size=20, weight="bold"))
        self.title_dash.grid(row=0, column=0, columnspan=2, padx=20, pady=20)

        # Tarjeta Ritmo Cardíaco
        self.card_bpm = ctk.CTkFrame(self.dashboard_frame, corner_radius=15)
        self.card_bpm.grid(row=1, column=0, padx=10, pady=10, sticky="nsew")
        ctk.CTkLabel(self.card_bpm, text="Ritmo Cardíaco (BPM)").pack(pady=(10,0))
        self.val_bpm = ctk.CTkLabel(self.card_bpm, text="--", font=ctk.CTkFont(size=30, weight="bold"), text_color="#ff4b4b")
        self.val_bpm.pack(pady=(0,10), padx=20)

        # Tarjeta Oxígeno
        self.card_spo2 = ctk.CTkFrame(self.dashboard_frame, corner_radius=15)
        self.card_spo2.grid(row=1, column=1, padx=10, pady=10, sticky="nsew")
        ctk.CTkLabel(self.card_spo2, text="Oxigenación (%)").pack(pady=(10,0))
        self.val_spo2 = ctk.CTkLabel(self.card_spo2, text="--", font=ctk.CTkFont(size=30, weight="bold"), text_color="#18a0fb")
        self.val_spo2.pack(pady=(0,10), padx=20)

        # Tarjeta Presión Arterial
        self.card_bp = ctk.CTkFrame(self.dashboard_frame, corner_radius=15)
        self.card_bp.grid(row=2, column=0, padx=10, pady=10, sticky="nsew")
        ctk.CTkLabel(self.card_bp, text="Presión Arterial (mmHg)").pack(pady=(10,0))
        self.val_bp = ctk.CTkLabel(self.card_bp, text="--", font=ctk.CTkFont(size=30, weight="bold"), text_color="#facc15")
        self.val_bp.pack(pady=(0,10), padx=20)

        # Tarjeta Temperatura
        self.card_temp = ctk.CTkFrame(self.dashboard_frame, corner_radius=15)
        self.card_temp.grid(row=2, column=1, padx=10, pady=10, sticky="nsew")
        ctk.CTkLabel(self.card_temp, text="Temperatura (°C)").pack(pady=(10,0))
        self.val_temp = ctk.CTkLabel(self.card_temp, text="--", font=ctk.CTkFont(size=30, weight="bold"), text_color="#f97316")
        self.val_temp.pack(pady=(0,10), padx=20)

        self.last_sync_label = ctk.CTkLabel(self.dashboard_frame, text="Última Sincronización: Calculando...", text_color="gray")
        self.last_sync_label.grid(row=3, column=0, columnspan=2, pady=20)

        # === COMPONENTES DE PRÓTESIS ===
        self.protesis_frame = ctk.CTkFrame(self.main_frame, fg_color="transparent")
        self.title_prot = ctk.CTkLabel(self.protesis_frame, text="Estado de la Prótesis BRASIE", font=ctk.CTkFont(size=20, weight="bold"))
        self.title_prot.grid(row=0, column=0, padx=20, pady=20)

        self.card_battery = ctk.CTkFrame(self.protesis_frame, corner_radius=15)
        self.card_battery.grid(row=1, column=0, padx=10, pady=10, sticky="nsew")
        ctk.CTkLabel(self.card_battery, text="Batería Restante (%)").pack(pady=(10,0))
        self.val_battery = ctk.CTkLabel(self.card_battery, text="--", font=ctk.CTkFont(size=30, weight="bold"), text_color="#22c55e")
        self.val_battery.pack(pady=(0,10), padx=40)

        # Variables para controlar hilo de actualización
        self.update_thread_running = True
        self.update_data_loop()

    def show_dashboard(self):
        self.protesis_frame.pack_forget()
        self.dashboard_frame.pack(fill="both", expand=True)

    def show_protesis(self):
        self.dashboard_frame.pack_forget()
        self.protesis_frame.pack(fill="both", expand=True)

    def fetch_data_from_db(self):
        """Consume datos frescos de la BD para refrescar la UI simulada"""
        try:
            # Leemos desde PostgreSQL para confirmar que la DB está viva
            reading = get_latest_sensor_reading()
            if reading:
                self.val_bpm.configure(text=str(reading['ritmo_cardiaco']))
                self.val_spo2.configure(text=str(reading['oxigeno']))
                self.val_bp.configure(text=str(reading['presion_arterial']))
                self.val_temp.configure(text=str(reading['temperatura']))
                if 'fecha_registro' in reading:
                    self.last_sync_label.configure(text=f"Última Sincronización: {reading['fecha_registro']}")
            
            # La batería la obtenemos directo del simulador para este ejemplo rápido
            self.val_battery.configure(text=f"{simulador_singleton.prosthesis_battery:.1f}%")
        except Exception as e:
            print(f"Error actualizando interfaz: {e}")
            self.status_label.configure(text="Status: Desconectado", text_color="red")

    def update_data_loop(self):
        if self.update_thread_running:
            self.fetch_data_from_db()
            # Programar la próxima actualización en la UI thread, cada 2 segundos
            self.after(2000, self.update_data_loop)

    def on_closing(self):
        self.update_thread_running = False
        simulador_singleton.stop()
        self.destroy()

if __name__ == "__main__":
    app = BMonApp()
    app.protocol("WM_DELETE_WINDOW", app.on_closing)
    app.mainloop()
