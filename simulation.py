import time
import random
import threading
from database import insert_sensor_reading, init_db

class HardwareSimulator:
    """
    Simulación Automática para el Modo Evaluación.
    Detecta de forma simulada la ausencia de hardware físico e inyecta datos 
    realistas periódicamente en la base de datos para pruebas locales.
    """
    def __init__(self):
        self.hardware_connected = False
        self.is_running = False
        self.thread = None
        self.baseline_heart_rate = 75
        self.baseline_oxygen = 98
        self.baseline_temp = 36.5
        self.systolic_base = 120
        self.diastolic_base = 80
        
        # Estado simulado de la prótesis
        self.prosthesis_battery = 85.0
        self.prosthesis_temp = 36.8

    def check_hardware(self):
        """
        Simula el chequeo de hardware físico (puertos serial, bluetooth, etc.)
        Retorna False para activar el Modo Demo en la evaluación local.
        """
        # Aquí iría la lógica de detectar el puerto Serial/Bluetooth.
        # Por requerimientos de la evaluación, siempre retornamos False si no hay.
        return False

    def get_simulated_readings(self):
        """
        Genera lecturas con una leve fluctuación natural.
        Manteniendo la lógica de negocio intacta.
        """
        # Fluctuación aleatoria
        self.baseline_heart_rate += random.uniform(-2, 2)
        # Limitar para mantener dentro de un rango realista
        self.baseline_heart_rate = max(60, min(100, self.baseline_heart_rate))
        
        self.baseline_oxygen += random.uniform(-0.5, 0.5)
        self.baseline_oxygen = max(90, min(100, self.baseline_oxygen))

        self.baseline_temp += random.uniform(-0.1, 0.1)
        self.baseline_temp = max(36.0, min(37.5, self.baseline_temp))

        sys = self.systolic_base + int(random.uniform(-5, 5))
        dia = self.diastolic_base + int(random.uniform(-3, 3))
        blood_pressure = f"{sys}/{dia}"
        
        # Batería desciende lentamente
        self.prosthesis_battery -= random.uniform(0.01, 0.05)
        self.prosthesis_battery = max(0, self.prosthesis_battery)

        return {
            "ritmo_cardiaco": round(self.baseline_heart_rate, 1),
            "oxigeno": round(self.baseline_oxygen, 1),
            "temperatura": round(self.baseline_temp, 1),
            "presion_arterial": blood_pressure,
            "prosthesis_battery": round(self.prosthesis_battery, 1),
            "prosthesis_temp": round(self.prosthesis_temp, 1)
        }

    def _loop(self):
        print("✅ [Simulador] Modo Demo Activado: Inyectando datos sintéticos cada 5 segundos.")
        while self.is_running:
            data = self.get_simulated_readings()
            
            # Guardar lecturas de sensores principales a BD
            insert_sensor_reading(
                oxigeno=data["oxigeno"],
                presion_arterial=data["presion_arterial"],
                ritmo_cardiaco=data["ritmo_cardiaco"],
                temperatura=data["temperatura"]
            )
            time.sleep(5) # Simular recolección de datos cada 5 segundos

    def start(self):
        """Inicia el thread de simulación si el hardware no está conectado."""
        self.hardware_connected = self.check_hardware()
        
        if not self.hardware_connected:
            self.is_running = True
            init_db() # Asegurar que las tablas existan antes de inyectar
            self.thread = threading.Thread(target=self._loop, daemon=True)
            self.thread.start()
        else:
            print("Hardware Físico detectado (Modo Producción).")

    def stop(self):
        self.is_running = False
        if self.thread:
            self.thread.join()

simulador_singleton = HardwareSimulator()
