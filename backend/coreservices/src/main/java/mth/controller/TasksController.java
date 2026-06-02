package mth.controller;

import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.web.bind.annotation.DeleteMapping;
import org.springframework.web.bind.annotation.CrossOrigin;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

import mth.models.Task;
import mth.services.TaskService;

@CrossOrigin(origins = "*")
@RestController
@RequestMapping("/taskservice")
public class TasksController {

	@Autowired
	TaskService TS;

	@PostMapping("/addtask")
	public Object addTask(@RequestBody Task T) {
		return TS.addTask(T);
	}

	@GetMapping("/listtask")
	public Object listTask() {
		return TS.listTask();
	}

	@DeleteMapping("/deletetask/{id}")
	public Object deleteTask(@PathVariable Long id) {
		return TS.deleteTask(id);
	}
}
