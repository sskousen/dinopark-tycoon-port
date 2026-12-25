import ghidra.app.script.GhidraScript;
public class NoSwitch extends GhidraScript { public void run() throws Exception { setAnalysisOption(currentProgram,"Decompiler Switch Analysis","false"); } }
