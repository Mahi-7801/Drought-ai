import ee
import sys
import io

original_input = __builtins__.input
class MockInput:
    def __init__(self):
        self.code = None

    def __call__(self, prompt):
        # We write the prompt and whatever has been printed to stdout to a file
        output = sys.stdout.getvalue()
        with open('auth_prompt.txt', 'w', encoding='utf-8') as f:
            f.write(output + '\n' + prompt + '\n')
            
        print("Waiting for auth code in code.txt...", file=original_stdout, flush=True)
        import time
        import os
        while not os.path.exists('code.txt'):
            time.sleep(1)
            
        with open('code.txt', 'r', encoding='utf-8') as f:
            code = f.read().strip()
        os.remove('code.txt')
        return code

__builtins__.input = MockInput()

original_stdout = sys.stdout
sys.stdout = io.StringIO()

try:
    ee.Authenticate(auth_mode='notebook', force=True)
finally:
    sys.stdout = original_stdout
    
print("Successfully authenticated!")
